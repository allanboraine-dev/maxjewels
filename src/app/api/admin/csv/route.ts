import { NextResponse } from "next/server";
import { buildCsvTemplate, dryRunValidateCatalogCsv } from "@/lib/csv";
import { getAuthenticatedAdmin, isDemoAdminSession } from "@/lib/supabase/server";
import { getActiveProducts } from "@/lib/catalog";

export const runtime = "nodejs";

export async function GET() {
  const csv = buildCsvTemplate();
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="max-jewels-catalog-template.csv"',
    },
  });
}

export async function POST(request: Request) {
  const admin = await getAuthenticatedAdmin();
  const isDemo = !admin && (await isDemoAdminSession());
  if (!admin && !isDemo) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { csv?: string; mode?: "dry-run" | "commit" };
  try {
    body = (await request.json()) as { csv?: string; mode?: "dry-run" | "commit" };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const csvText = body.csv ?? "";
  if (!csvText.trim()) {
    return NextResponse.json({ error: "CSV content is empty." }, { status: 400 });
  }

  const existingProducts = await getActiveProducts();
  const report = dryRunValidateCatalogCsv(csvText, existingProducts);

  if (body.mode !== "commit") {
    return NextResponse.json({ mode: "dry-run", report });
  }

  if (!admin) {
    return NextResponse.json(
      { error: "CSV commit requires live Supabase credentials in .env.local. Dry-run preview works in demo mode." },
      { status: 503 }
    );
  }

  if (report.errorRows.length > 0) {
    return NextResponse.json(
      {
        error: "Resolve all validation errors before committing.",
        report,
      },
      { status: 400 }
    );
  }

  const { data: categories, error: catError } = await admin.supabase
    .from("categories")
    .select("id, slug");

  if (catError || !categories) {
    return NextResponse.json({ error: "Could not load categories." }, { status: 500 });
  }

  const catMap = new Map(categories.map((c) => [c.slug, c.id]));

  // Commit in batches of 25 rows
  const batchSize = 25;
  let committed = 0;

  for (let i = 0; i < report.validRows.length; i += batchSize) {
    const batch = report.validRows.slice(i, i + batchSize);
    for (const row of batch) {
      const categoryId = catMap.get(row.categorySlug);
      if (!categoryId) continue;

      const { data: productRow, error: prodErr } = await admin.supabase
        .from("products")
        .upsert(
          {
            slug: row.productSlug,
            title: row.title,
            category_id: categoryId,
            description: row.description,
            finish: row.finish,
            is_active: row.isActive,
            is_featured: row.isFeatured,
          },
          { onConflict: "slug" }
        )
        .select("id")
        .single();

      if (prodErr || !productRow) {
        return NextResponse.json(
          { error: `Failed on row ${row.rowNumber} (${row.sku}): ${prodErr?.message}` },
          { status: 500 }
        );
      }

      const { error: varErr } = await admin.supabase.from("product_variants").upsert(
        {
          product_id: productRow.id,
          sku: row.sku,
          label: row.label,
          price_cents_zar: row.priceCentsZar,
          stock_qty: row.stockQty,
          image_urls: row.imageUrls,
        },
        { onConflict: "sku" }
      );

      if (varErr) {
        return NextResponse.json(
          { error: `Variant upsert failed on SKU ${row.sku}: ${varErr.message}` },
          { status: 500 }
        );
      }

      committed++;
    }
  }

  return NextResponse.json({
    mode: "commit",
    committed,
    report,
  });
}
