<?php

namespace App\Repository;

use App\Entity\Account;
use App\Entity\Category;
use App\Entity\CategorySource;
use App\Entity\Movement;
use App\Entity\User;
use App\Movement\MovementFilter;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\ORM\Query\ResultSetMapping;
use Doctrine\ORM\QueryBuilder;
use Doctrine\ORM\Tools\Pagination\Paginator;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<Movement>
 */
class MovementRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Movement::class);
    }

    /**
     * Una página de los movimientos del usuario que cumplen el filtro, del más reciente al más antiguo.
     *
     * Dentro de un día manda el id ascendente: el Excel va del más reciente al más
     * antiguo y se guarda en ese orden. Además deja un orden estable entre páginas.
     *
     * La categoría se trae en la misma consulta. Al ser una relación a uno, el
     * Paginator no necesita la consulta extra de fetchJoinCollection.
     *
     * @see https://www.doctrine-project.org/projects/doctrine-orm/en/3.8/tutorials/pagination.html
     *
     * @return Paginator<Movement>
     */
    public function findPageForUser(User $user, MovementFilter $filter, int $page, int $perPage): Paginator
    {
        $qb = $this->createQueryBuilder('m')
            ->addSelect('c')
            ->join('m.account', 'a')
            ->leftJoin('m.category', 'c')
            ->where('a.user = :user')
            ->setParameter('user', $user)
            ->orderBy('m.bookingDate', 'DESC')
            ->addOrderBy('m.id', 'ASC')
            ->setFirstResult(($page - 1) * $perPage)
            ->setMaxResults($perPage);
        $this->applyFilter($qb, $filter);

        return new Paginator($qb->getQuery(), fetchJoinCollection: false);
    }

    /**
     * Añade a la consulta las condiciones de los filtros informados. Un texto vacío cuenta como sin filtro.
     *
     * El texto se busca con LIKE, escapando sus comodines para que «%» y «_» se busquen tal cual.
     * Los importes mínimo y máximo se comparan sin signo, como en el diseño.
     *
     * @see https://www.doctrine-project.org/projects/doctrine-orm/en/3.8/reference/dql-doctrine-query-language.html#other-expressions-1
     * @see https://www.doctrine-project.org/projects/doctrine-orm/en/3.8/reference/dql-doctrine-query-language.html#dql-functions
     */
    private function applyFilter(QueryBuilder $qb, MovementFilter $filter): void
    {
        $filled = static fn (?string $value): bool => null !== $value && '' !== $value;

        if ($filled($filter->q)) {
            $qb->andWhere("LOWER(m.description) LIKE LOWER(:q) ESCAPE '\\'")
                ->setParameter('q', '%'.addcslashes((string) $filter->q, '%_\\').'%');
        }
        if ($filled($filter->from)) {
            $qb->andWhere('m.bookingDate >= :from')->setParameter('from', $filter->from);
        }
        if ($filled($filter->to)) {
            $qb->andWhere('m.bookingDate <= :to')->setParameter('to', $filter->to);
        }
        if ($filled($filter->min)) {
            $qb->andWhere('ABS(m.amount) >= :min')->setParameter('min', $filter->min);
        }
        if ($filled($filter->max)) {
            $qb->andWhere('ABS(m.amount) <= :max')->setParameter('max', $filter->max);
        }
        if ('expense' === $filter->type) {
            $qb->andWhere('m.amount < 0');
        } elseif ('income' === $filter->type) {
            $qb->andWhere('m.amount > 0');
        }
        if ($filter->uncategorized()) {
            $qb->andWhere('m.category IS NULL');
        } elseif (null !== $filter->categoryId()) {
            $qb->andWhere('m.category = :categoryId')->setParameter('categoryId', $filter->categoryId());
        }
    }

    /**
     * Ingresos y gastos del usuario sumados por mes y categoría (null = sin categoría), en el rango dado.
     * Los gastos van en positivo. Las sumas llegan como texto decimal, sin pasar por float.
     *
     * Es SQL nativo porque DQL no tiene una función para sacar el mes de una fecha.
     *
     * @see https://www.doctrine-project.org/projects/doctrine-orm/en/3.8/reference/native-sql.html#the-nativequery-class
     * @see https://www.doctrine-project.org/projects/doctrine-orm/en/3.8/reference/native-sql.html#scalar-results
     *
     * @return list<array{month: string, categoryId: ?int, income: numeric-string, expense: numeric-string}>
     */
    public function sumByMonthAndCategory(User $user, string $from, string $to): array
    {
        $rsm = new ResultSetMapping();
        $rsm->addScalarResult('month', 'month');
        $rsm->addScalarResult('category_id', 'categoryId');
        $rsm->addScalarResult('income', 'income');
        $rsm->addScalarResult('expense', 'expense');

        $rows = $this->getEntityManager()->createNativeQuery(
            "SELECT to_char(m.booking_date, 'YYYY-MM') AS month, m.category_id,
                    COALESCE(SUM(CASE WHEN m.amount > 0 THEN m.amount END), 0) AS income,
                    COALESCE(SUM(CASE WHEN m.amount < 0 THEN -m.amount END), 0) AS expense
             FROM movement m
             JOIN account a ON a.id = m.account_id
             WHERE a.user_id = ? AND m.booking_date >= ? AND m.booking_date <= ?
             GROUP BY 1, 2
             ORDER BY 1",
            $rsm,
        )
            ->setParameter(1, $user->getId())
            ->setParameter(2, $from)
            ->setParameter(3, $to)
            ->getScalarResult();

        return array_map(static fn (array $row): array => [
            'month' => $row['month'],
            'categoryId' => null === $row['categoryId'] ? null : (int) $row['categoryId'],
            'income' => $row['income'],
            'expense' => $row['expense'],
        ], $rows);
    }

    /**
     * Fechas contables del primer y el último movimiento del usuario, o null si no tiene ninguno.
     *
     * @return array{0: string, 1: string}|null
     */
    public function bookingDateRange(User $user): ?array
    {
        $row = $this->createQueryBuilder('m')
            ->select('MIN(m.bookingDate) AS first', 'MAX(m.bookingDate) AS last')
            ->join('m.account', 'a')
            ->where('a.user = :user')
            ->setParameter('user', $user)
            ->getQuery()
            ->getSingleResult();

        return null === $row['first'] ? null : [$row['first'], $row['last']];
    }

    public function findOneForUser(int $id, User $user): ?Movement
    {
        return $this->createQueryBuilder('m')
            ->join('m.account', 'a')
            ->where('m.id = :id')
            ->andWhere('a.user = :user')
            ->setParameter('id', $id)
            ->setParameter('user', $user)
            ->getQuery()
            ->getOneOrNullResult();
    }

    public function countUncategorized(User $user): int
    {
        return (int) $this->createQueryBuilder('m')
            ->select('COUNT(m.id)')
            ->join('m.account', 'a')
            ->where('a.user = :user')
            ->andWhere('m.category IS NULL')
            ->setParameter('user', $user)
            ->getQuery()
            ->getSingleScalarResult();
    }

    /**
     * Descripciones distintas de los movimientos sin categoría del usuario, las más recientes primero.
     *
     * @return list<string>
     */
    public function findUncategorizedDescriptions(User $user, int $limit): array
    {
        return $this->createQueryBuilder('m')
            ->select('m.description', 'MAX(m.bookingDate) AS HIDDEN lastDate')
            ->join('m.account', 'a')
            ->where('a.user = :user')
            ->andWhere('m.category IS NULL')
            ->groupBy('m.description')
            ->orderBy('lastDate', 'DESC')
            ->addOrderBy('m.description', 'ASC')
            ->setParameter('user', $user)
            ->setMaxResults($limit)
            ->getQuery()
            ->getSingleColumnResult();
    }

    /**
     * Cuántos movimientos del usuario tiene cada una de las descripciones dadas.
     *
     * @param list<string> $descriptions
     *
     * @return array<string, int> descripción → número de movimientos (contando el propio)
     */
    public function countByDescription(User $user, array $descriptions): array
    {
        if ([] === $descriptions) {
            return [];
        }

        $rows = $this->createQueryBuilder('m')
            ->select('m.description', 'COUNT(m.id) AS total')
            ->join('m.account', 'a')
            ->where('a.user = :user')
            ->andWhere('m.description IN (:descriptions)')
            ->setParameter('user', $user)
            ->setParameter('descriptions', $descriptions)
            ->groupBy('m.description')
            ->getQuery()
            ->getArrayResult();

        $counts = [];
        foreach ($rows as $row) {
            $counts[$row['description']] = (int) $row['total'];
        }

        return $counts;
    }

    /**
     * Para cada descripción dada, la categoría de su movimiento categorizado más reciente del usuario.
     *
     * Mismo orden que la lista (fecha contable descendente y, dentro de un día, id ascendente),
     * así que el primero de cada descripción es el más reciente.
     *
     * @see https://www.doctrine-project.org/projects/doctrine-orm/en/3.8/reference/query-builder.html#working-with-querybuilder
     *
     * @param list<string> $descriptions
     *
     * @return array<string, Category> descripción → categoría (solo las que tienen alguna)
     */
    public function latestCategoryByDescription(User $user, array $descriptions): array
    {
        if ([] === $descriptions) {
            return [];
        }

        /** @var list<Movement> $movements */
        $movements = $this->createQueryBuilder('m')
            ->addSelect('c')
            ->join('m.account', 'a')
            ->join('m.category', 'c')
            ->where('a.user = :user')
            ->andWhere('m.description IN (:descriptions)')
            ->setParameter('user', $user)
            ->setParameter('descriptions', $descriptions)
            ->orderBy('m.bookingDate', 'DESC')
            ->addOrderBy('m.id', 'ASC')
            ->getQuery()
            ->getResult();

        $categories = [];
        foreach ($movements as $movement) {
            $category = $movement->getCategory();
            if (null !== $category) {
                $categories[$movement->getDescription()] ??= $category;
            }
        }

        return $categories;
    }

    /**
     * Pone la categoría a todos los movimientos del usuario con esa descripción.
     * Un UPDATE de DQL no admite JOIN, así que las cuentas del usuario van en una subconsulta.
     *
     * @see https://www.doctrine-project.org/projects/doctrine-orm/en/3.8/reference/dql-doctrine-query-language.html#update-queries
     *
     * @return int movimientos actualizados
     */
    public function categorizeByDescription(User $user, string $description, ?Category $category, ?CategorySource $source): int
    {
        return $this->getEntityManager()->createQuery(
            'UPDATE '.Movement::class.' m SET m.category = :category, m.categorySource = :source
             WHERE m.description = :description
             AND m.account IN (SELECT a FROM '.Account::class.' a WHERE a.user = :user)'
        )
            ->setParameter('category', $category)
            ->setParameter('source', $source?->value)
            ->setParameter('description', $description)
            ->setParameter('user', $user)
            ->execute();
    }

    /**
     * Deja sin categoría (ni origen) los movimientos de una categoría que se va a borrar.
     *
     * @return int movimientos actualizados
     */
    public function uncategorizeByCategory(Category $category): int
    {
        return $this->getEntityManager()->createQuery(
            'UPDATE '.Movement::class.' m SET m.category = NULL, m.categorySource = NULL WHERE m.category = :category'
        )
            ->setParameter('category', $category)
            ->execute();
    }
}
