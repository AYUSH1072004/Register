import { useState } from "react";
import axios from "axios";

declare global {
  interface Window {
    Razorpay: any;
  }
}

interface FormState {
  mobile: string;
  surname: string;
  name: string;
  dob: string;
  gender: string;
  email: string;
  confirmEmail: string;
  password: string;
  address: string;
  state: string;
  city: string;
  pincode: string;
  ciap: string;
}

const FIXED_AMOUNT = 500;

const PaymentForm = () => {
  const [form, setForm] = useState<FormState>({
    mobile: "",
    surname: "",
    name: "",
    dob: "",
    gender: "",
    email: "",
    confirmEmail: "",
    password: "",
    address: "",
    state: "",
    city: "",
    pincode: "",
    ciap: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // 🔹 Password strength
  const getPasswordStrength = (password: string) => {
    let score = 0;
    if (password.length >= 8) score++;
    if (/[a-z]/.test(password)) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[@$!%*#?&]/.test(password)) score++;

    if (score <= 1) return { label: "Weak", color: "bg-red-500", percent: 20 };
    if (score === 2) return { label: "Fair", color: "bg-orange-500", percent: 40 };
    if (score === 3) return { label: "Good", color: "bg-yellow-500", percent: 60 };
    if (score === 4) return { label: "Strong", color: "bg-blue-500", percent: 80 };
    return { label: "Very Strong", color: "bg-green-600", percent: 100 };
  };

  const strength = getPasswordStrength(form.password);

  // 🔹 Load Razorpay SDK
  const loadRazorpay = () =>
    new Promise<void>((resolve, reject) => {
      if (window.Razorpay) return resolve();

      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve();
      script.onerror = () => reject(new Error("Razorpay SDK failed to load"));
      document.body.appendChild(script);
    });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;

    if (name === "mobile" || name === "pincode") {
      if (!/^\d*$/.test(value)) return;
    }

    setForm({ ...form, [name]: value });
  };

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!form.name || !form.email || !form.mobile) {
      setError("Please fill all required fields");
      return;
    }

    if (form.email !== form.confirmEmail) {
      setError("Emails do not match");
      return;
    }

    if (loading) return;
    setLoading(true);

    try {
      await loadRazorpay();

      // ✅ SECURE: backend amount fixed
      const orderRes = await axios.post("/api/create-order");

      const { order_id } = orderRes.data;
      if (!order_id) throw new Error("Order ID not received");

      const rzp = new window.Razorpay({
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        order_id,
        amount: FIXED_AMOUNT * 100,
        currency: "INR",
        name: "GPICC",
        description: "Registration + Payment",

        prefill: {
          name: form.name,
          email: form.email,
          contact: form.mobile,
        },

        handler: async (res: any) => {
          try {
            await axios.post("/api/submit-form", {
              ...form,
              mobile: form.mobile.replace(/^0+/, ""),
              payment_id: res.razorpay_payment_id,
              order_id: res.razorpay_order_id,
              signature: res.razorpay_signature,
            });

            setSuccess(true);
          } catch (err: any) {
            setError(
              err.response?.data?.error ||
              "Payment verification failed"
            );
          }
        },

        modal: {
          ondismiss: () => setLoading(false),
        },

        theme: { color: "#2563eb" },
      });

      rzp.open();
    } catch (err: any) {
      setError(err.message || "Payment failed");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="max-w-lg mx-auto mt-10 p-6 bg-green-50 rounded-xl shadow text-center">
        <h2 className="text-xl font-semibold text-green-700">
          Registration & Payment Successful ✅
        </h2>
        <p className="mt-2 text-green-600">
          Your data and payment have been saved.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handlePayment}
      className="w-full max-w-5xl mx-auto mt-10 p-6 rounded-xl shadow bg-white dark:bg-gray-900"
    >
      <h2 className="text-xl font-semibold mb-6 text-center dark:text-white">
        Registration + Payment (₹500)
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          ["mobile", "Mobile *"],
          ["surname", "Surname *"],
          ["name", "Name *"],
          ["dob", "DOB *", "date"],
          ["email", "Email *", "email"],
          ["confirmEmail", "Confirm Email *", "email"],
          ["state", "State *"],
          ["city", "City *"],
          ["pincode", "Pincode *"],
        ].map(([name, label, type = "text"]) => (
          <div key={name}>
            <label className="text-sm dark:text-gray-300">{label}</label>
            <input
              type={type as string}
              name={name}
              value={(form as any)[name]}
              onChange={handleChange}
              className="w-full px-3 py-2 rounded border dark:bg-gray-800 dark:text-white"
            />
          </div>
        ))}

        {/* Address */}
        <div className="md:col-span-2">
          <label className="text-sm dark:text-gray-300">Address *</label>
          <textarea
            name="address"
            value={form.address}
            onChange={handleChange}
            className="w-full px-3 py-2 rounded border dark:bg-gray-800 dark:text-white"
          />
        </div>

        {/* Password */}
        <div>
          <label className="text-sm dark:text-gray-300">Password *</label>
          <input
            type="password"
            name="password"
            value={form.password}
            onChange={handleChange}
            className="w-full px-3 py-2 rounded border dark:bg-gray-800 dark:text-white"
          />

          {form.password && (
            <>
              <div className="h-2 w-full bg-gray-200 dark:bg-gray-700 rounded mt-2">
                <div
                  className={`h-2 rounded ${strength.color}`}
                  style={{ width: `${strength.percent}%` }}
                />
              </div>
              <p className="text-xs mt-1 dark:text-gray-300">
                Strength: <b>{strength.label}</b>
              </p>
            </>
          )}
        </div>

        {/* CIAP */}
        <div>
          <label className="text-sm text-white">CIAP Number</label>
          <input
            name="ciap"
            value={form.ciap}
            onChange={handleChange}
            className="w-full px-3 py-2 rounded border dark:bg-gray-800 dark:text-white"
          />
        </div>

        {/* Gender */}
        <div className="md:col-span-2">
          <label className="text-sm text-white">Gender *</label>
          <div className="flex gap-6 mt-2 text-white">
            {["Male", "Female"].map((g) => (
              <label key={g} className="flex gap-2">
                <input
                  type="radio"
                  name="gender"
                  value={g}
                  checked={form.gender === g}
                  onChange={handleChange}
                />
                {g}
              </label>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <p className="text-sm text-red-500 mt-4 text-center">
          {error}
        </p>
      )}

      <div className="mt-6 text-right">
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-60"
        >
          {loading ? "Processing..." : "Pay ₹500 & Submit"}
        </button>
      </div>
    </form>
  );
};

export default PaymentForm;
