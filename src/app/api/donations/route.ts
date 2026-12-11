/**
 * Public donation form submissions have been retired in favour of the official
 * donation-link hub. Historical payment webhooks remain in place so previously
 * started payments can still be reconciled.
 */
export async function POST() {
  return Response.json(
    {
      error: "PUBLIC_DONATION_FORM_RETIRED",
      message: "Use an approved donation destination from the donation hub.",
    },
    { status: 410 },
  );
}
