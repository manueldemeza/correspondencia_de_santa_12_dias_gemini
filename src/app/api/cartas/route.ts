import { NextResponse } from "next/server";
import { obtenerCartasRecientes } from "@/lib/santa";

export const dynamic = "force-dynamic";

export async function GET() {
  const cartas = await obtenerCartasRecientes();
  return NextResponse.json(
    { cartas },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
