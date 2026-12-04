<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\Import;
use App\Entity\User;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<Import>
 */
class ImportRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Import::class);
    }

    /**
     * Importaciones de las cuentas del usuario, la más reciente primero.
     *
     * @return list<Import>
     */
    public function findForUser(User $user): array
    {
        return $this->createQueryBuilder('i')
            ->join('i.account', 'a')
            ->where('a.user = :user')
            ->setParameter('user', $user)
            ->orderBy('i.importedAt', 'DESC')
            ->addOrderBy('i.id', 'DESC')
            ->getQuery()
            ->getResult();
    }
}
