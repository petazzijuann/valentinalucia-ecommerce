import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma/client";
import { couponDiscount, couponProblem } from "@/lib/coupons";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const schema = z.object({
  code:     z.string().min(1),
  subtotal: z.number().positive(),
});

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  // Freno para que no se puedan adivinar códigos probando muchos seguidos.
  if (!rateLimit(`coupon:${clientIp(request)}`, 15, 10 * 60_000)) {
    return NextResponse.json({ error: "rate_limit" }, { status: 429 });
  }

  const { code, subtotal } = parsed.data;

  const coupon = await prisma.coupon.findUnique({
    where: { code: code.trim().toUpperCase() },
  });

  if (!coupon) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const problem = couponProblem(coupon, subtotal);
  if (problem) {
    return NextResponse.json(
      { error: problem, ...(problem === "min_purchase" && { min: Number(coupon.min_purchase) }) },
      { status: 400 }
    );
  }

  return NextResponse.json({
    code:            coupon.code,
    type:            coupon.type,
    value:           coupon.value !== null ? Number(coupon.value) : null,
    discount_amount: couponDiscount(coupon, subtotal),
    min_purchase:    coupon.min_purchase !== null ? Number(coupon.min_purchase) : null,
  });
}
