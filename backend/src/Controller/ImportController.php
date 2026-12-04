<?php

declare(strict_types=1);

namespace App\Controller;

use App\Entity\Import;
use App\Entity\User;
use App\Import\IbanMismatchException;
use App\Import\ImportResult;
use App\Import\InvalidStatementException;
use App\Import\StatementImporter;
use App\Repository\ImportRepository;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\File\UploadedFile;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\MapUploadedFile;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

final class ImportController extends AbstractController
{
    /**
     * Histórico de importaciones del usuario, la más reciente primero.
     */
    #[Route('/api/imports', name: 'api_imports_list', methods: ['GET'])]
    public function list(#[CurrentUser] User $user, ImportRepository $imports): JsonResponse
    {
        return $this->json(['items' => array_map($this->item(...), $imports->findForUser($user))]);
    }

    /**
     * Sube el Excel del banco (campo multipart "file"). Si falta el fichero, MapUploadedFile responde 422.
     *
     * @see https://symfony.com/doc/current/controller.html#mapping-uploaded-files
     */
    #[Route('/api/imports', name: 'api_imports_create', methods: ['POST'])]
    public function create(
        #[CurrentUser] User $user,
        #[MapUploadedFile] UploadedFile $file,
        StatementImporter $importer,
    ): JsonResponse {
        try {
            $result = $importer->import($user, $file->getPathname(), $file->getClientOriginalName());
        } catch (InvalidStatementException|IbanMismatchException $e) {
            return $this->json(['error' => $e->getMessage()], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        return $this->json($this->summary($result), Response::HTTP_CREATED);
    }

    /**
     * @return array<string, int|string|null>
     */
    private function summary(ImportResult $result): array
    {
        return $this->item($result->import) + [
            'pendingCount' => $result->pendingCount,
            'balance' => $result->balance,
        ];
    }

    /**
     * @return array<string, int|string|null>
     */
    private function item(Import $import): array
    {
        return [
            'id' => $import->getId(),
            'importedAt' => $import->getImportedAt()->format(\DATE_ATOM),
            'filename' => $import->getFilename(),
            'periodFrom' => $import->getPeriodFrom()->format('Y-m-d'),
            'periodTo' => $import->getPeriodTo()->format('Y-m-d'),
            'newCount' => $import->getNewCount(),
            'autoCategorizedCount' => $import->getAutoCategorizedCount(),
            'duplicateCount' => $import->getDuplicateCount(),
        ];
    }
}
