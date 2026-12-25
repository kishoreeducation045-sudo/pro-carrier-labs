"use client";

declare global {
  interface Window {
    Razorpay: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (res: { error?: { description?: string } }) => void) => void;
    };
  }
}

export function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(false);
      return;
    }
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export interface StudentRegistrationData {
  fullName?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  couponCode?: string;
}

export interface CheckoutOptions {
  courseId: string;
  courseTitle?: string;
  onSuccess?: (data: Record<string, unknown>) => void;
  onError?: (err: Error) => void;
  onClose?: () => void;
  additionalStudentData?: StudentRegistrationData;
}

export async function initiateCourseCheckout(options: CheckoutOptions) {
  const { courseId, onSuccess, onError, onClose, additionalStudentData } = options;

  try {
    // 1. Create order on server with student details
    const res = await fetch(`/api/enroll/${courseId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(additionalStudentData || {}),
    });

    const orderData = await res.json();

    if (!res.ok) {
      throw new Error(orderData.error || "Failed to initialize order");
    }

    // 2. Ensure Razorpay script loaded
    const scriptLoaded = await loadRazorpayScript();
    if (!scriptLoaded) {
      throw new Error("Razorpay SDK failed to load. Please check your internet connection.");
    }

    // 3. Configure Razorpay modal
    const rzpOptions = {
      key: orderData.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      amount: orderData.amount,
      currency: orderData.currency || "INR",
      name: "ProCareerLabs",
      description: orderData.courseName || "AI Workshop Enrollment",
      image: `${window.location.origin}/logo.jpeg`,
      order_id: orderData.orderId,
      prefill: {
        name: orderData.prefill?.name || additionalStudentData?.fullName || "",
        email: orderData.prefill?.email || additionalStudentData?.email || "",
        contact: additionalStudentData?.phone || orderData.prefill?.contact || "",
      },
      theme: {
        color: "#1e6fff",
        backdrop_color: "rgba(10, 15, 30, 0.9)",
      },
      modal: {
        ondismiss: function () {
          if (onClose) onClose();
        },
      },
      handler: async function (response: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }) {
        try {
          // 4. Verify payment on server & save UTR + details to DB
          const verifyRes = await fetch("/api/payments/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              course_id: orderData.courseId,
              userId: orderData.userId,
              email: orderData.prefill?.email || additionalStudentData?.email,
              fullName: orderData.prefill?.name || additionalStudentData?.fullName,
              phone: additionalStudentData?.phone || orderData.prefill?.contact,
              address: additionalStudentData?.address,
              city: additionalStudentData?.city,
              state: additionalStudentData?.state,
              pincode: additionalStudentData?.pincode,
              appliedCoupon: orderData.appliedCoupon || additionalStudentData?.couponCode || "",
              originalPrice: orderData.originalPrice,
            }),
          });

          const verifyData = await verifyRes.json();

          if (!verifyRes.ok) {
            throw new Error(verifyData.error || "Payment verification failed");
          }

          if (onSuccess) {
            onSuccess(verifyData);
          } else {
            // Redirect to workshop confirmation & WhatsApp community page
            const slug = verifyData.courseSlug || orderData.courseSlug || "ai-masterclass";
            const studentCode = verifyData.studentId || "";
            const utr = verifyData.utrId || "";
            const refCode = verifyData.referralCode || "";
            window.location.href = `/workshops/${slug}/confirmation?studentId=${encodeURIComponent(studentCode)}&utr=${encodeURIComponent(utr)}&orderId=${encodeURIComponent(response.razorpay_order_id)}&ref=${encodeURIComponent(refCode)}`;
          }
        } catch (verifyErr: unknown) {
          const errObj = verifyErr instanceof Error ? verifyErr : new Error("Verification failed");
          if (onError) onError(errObj);
          else alert(`Verification failed: ${errObj.message}`);
        }
      },
    };

    const rzp = new window.Razorpay(rzpOptions);
    rzp.on("payment.failed", function (response: { error?: { description?: string } }) {
      const desc = response.error?.description || "Transaction cancelled";
      if (onError) onError(new Error(desc));
      else alert(`Payment Failed: ${desc}`);
    });

    rzp.open();
  } catch (error: unknown) {
    console.error("Checkout initiation error:", error);
    const errObj = error instanceof Error ? error : new Error("Checkout error");
    if (onError) onError(errObj);
    else alert(`Checkout error: ${errObj.message}`);
  }
}
