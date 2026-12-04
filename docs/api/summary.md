# `GET /api/summary` — Totales por mes y categoría

Ingresos y gastos del usuario autenticado, sumados por mes y por categoría, en un rango de fechas.
Implementación: `backend/src/Controller/SummaryController.php` y `backend/src/Summary/SummaryCalculator.php`.

## Petición

```
GET /api/summary?from=2026-10-01&to=2026-11-30
```

| Parámetro | Formato    | Por defecto                                | Notas                              |
|-----------|------------|--------------------------------------------|------------------------------------|
| `from`    | `Y-m-d`    | fecha del primer movimiento del usuario    | incluida; filtra por fecha contable |
| `to`      | `Y-m-d`    | fecha del último movimiento del usuario    | incluida                           |

Es el mismo criterio de fechas que `GET /api/movements?from&to`, así que los totales de un mes coinciden con la suma de los movimientos filtrados por ese mes. Un parámetro vacío (`from=`) cuenta como no enviado.

## Respuesta 200

```json
{
  "from": "2026-10-01",
  "to": "2026-11-30",
  "totals": { "income": "2150.20", "expense": "892.55", "net": "1257.65" },
  "months": [
    {
      "month": "2026-10",
      "income": "2150.00", "expense": "892.45", "net": "1257.55",
      "categories": [
        { "categoryId": 2, "income": "0.00", "expense": "850.00", "net": "-850.00" },
        { "categoryId": 1, "income": "0.00", "expense": "42.45", "net": "-42.45" },
        { "categoryId": 3, "income": "2150.00", "expense": "0.00", "net": "2150.00" }
      ]
    },
    {
      "month": "2026-11",
      "income": "0.20", "expense": "0.10", "net": "0.10",
      "categories": [
        { "categoryId": 1, "income": "0.20", "expense": "0.10", "net": "0.10" }
      ]
    }
  ],
  "categories": [
    { "category": { "id": 2, "name": "Hogar", "color": "morado", "icon": "house" },
      "income": "0.00", "expense": "850.00", "net": "-850.00" },
    { "category": { "id": 1, "name": "Supermercado", "color": "naranja", "icon": "shopping-cart" },
      "income": "0.20", "expense": "42.55", "net": "-42.35" },
    { "category": { "id": 3, "name": "Nómina", "color": "verde", "icon": "banknote" },
      "income": "2150.00", "expense": "0.00", "net": "2150.00" }
  ]
}
```

- **`from` / `to`:** el rango efectivo, ya con los valores por defecto aplicados. Van a `null` si el usuario no tiene movimientos.
- **Importes:** texto decimal con 2 decimales, como `amount` en `/api/movements`. Para hacer cuentas exactas en el front, no usar `parseFloat`.
  - `income`: suma de los importes positivos.
  - `expense`: suma de los importes negativos, **en positivo**.
  - `net`: `income − expense`, con signo (el «ahorro» del diseño).
- **`totals`:** totales de todo el rango.
- **`months`:**
  - En orden ascendente, en formato `YYYY-MM`.
  - Van del primer al último mes **con movimientos** dentro del rango. Si se pide de enero a diciembre y solo hay datos de agosto a octubre, salen agosto, septiembre y octubre.
  - Los meses intermedios sin movimientos salen a `"0.00"` con `categories: []`.
  - Si `from`/`to` caen a mitad de mes, ese mes solo suma los días del rango.
- **`months[].categories`:**
  - Desglose del mes.
  - Solo aparecen las categorías con movimientos ese mes.
  - Cada categoría se cita por `categoryId`; sus datos están en `categories`. `null` es «sin categoría».
- **`categories`:**
  - Totales del rango por categoría, con `id`, `name`, `color` e `icon`, como en `/api/categories`.
  - Solo aparecen las categorías con movimientos en el rango.
  - Van de mayor a menor `expense` (a igual gasto, por id), y **«sin categoría» (`category: null`) siempre la última**.
  - `months[].categories` sigue el mismo orden.
- **Sin movimientos:** `{"from": null, "to": null, "totals": {"income": "0.00", "expense": "0.00", "net": "0.00"}, "months": [], "categories": []}`.

## Errores

| Código | Cuándo |
|--------|--------|
| 401    | sin sesión |
| 422    | `from`/`to` no son fechas `Y-m-d` válidas (`01/10/2026`, `2026-02-30`), o `from` es posterior a `to` |

## Limitaciones

- Se supone una sola moneda (EUR). Si el usuario tuviera cuentas en varias monedas, sus importes se sumarían mezclados.
- El porcentaje de cada categoría y la variación frente al mes anterior que muestra el diseño no vienen en la API: el front los calcula con estos datos.
