"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import api from "@/lib/api";

export default function PaymentSuccessPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { restaurantId, qrToken } = params;
  const [countdown, setCountdown] = useState(5);
  const [confirmingPayment, setConfirmingPayment] = useState(false);

  useEffect(() => {
    // Prevent duplicate payment confirmations
    if (confirmingPayment) return;

    // Confirm payment on the backend
    const orderIds = searchParams.get("orderIds");
    if (orderIds) {
      setConfirmingPayment(true);
      const orderIdArray = orderIds.split(",");
      api
        .post("/payment/confirm-bulk", { orderIds: orderIdArray })
        .then(() => console.log("Bulk payment confirmed"))
        .catch((error) =>
          console.error("Failed to confirm bulk payment:", error),
        );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run only once on mount

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          router.push(`/r/${restaurantId}/t/${qrToken}/menu`);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [restaurantId, qrToken, router]);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-md p-8 max-w-md w-full text-center">
        <div className="mb-6">
          <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
            <svg
              className="w-8 h-8 text-green-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
        </div>

        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Payment Successful!
        </h1>
        <p className="text-gray-600 mb-8">
          Thank you for your payment. Your order has been confirmed.
        </p>

        <div className="space-y-4">
          <button
            onClick={() => router.push(`/r/${restaurantId}/t/${qrToken}/menu`)}
            className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700"
          >
            Place Another Order
          </button>

          <button
            onClick={() =>
              router.push(`/r/${restaurantId}/t/${qrToken}/orders`)
            }
            className="w-full border border-gray-300 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-50"
          >
            View All Orders
          </button>
        </div>

        <p className="text-sm text-gray-500 mt-6">
          Redirecting to menu in {countdown} seconds...
        </p>
      </div>
    </div>
  );
}
