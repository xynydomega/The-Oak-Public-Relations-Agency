import { useState, type FormEvent } from "react";

type Status = "idle" | "loading" | "success" | "error";

export function Newsletter() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (status === "loading") return;

    setStatus("loading");
    setMessage("");

    const formData = new FormData(event.currentTarget);
    const website = String(formData.get("website") || "");

    try {
      const response = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, website }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.error || "Something went wrong. Please try again.");
      }

      setStatus("success");
      setMessage(data.message || "You're subscribed. Watch your inbox.");
      setEmail("");
    } catch (error) {
      setStatus("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    }
  };

  return (
    <section className="px-6 lg:px-20 mt-32">
      <div className="max-w-4xl mx-auto bg-[#9C6B3E]/10 rounded-[3rem] p-12 lg:p-20 text-center border border-[#9C6B3E]/20 backdrop-blur-sm">
        <h2 className="text-3xl lg:text-5xl font-lora font-bold text-[#EFEAE2] mb-8">
          Stay <span className="italic">informed.</span>
        </h2>

        <p className="text-[#EFEAE2]/70 font-montserrat mb-12 text-lg">
          Receive our latest perspectives on reputation and communication
          directly in your inbox.
        </p>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col md:flex-row gap-4 max-w-md mx-auto"
        >
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="hidden"
          />

          <label htmlFor="newsletter-email" className="sr-only">
            Email address
          </label>

          <input
            id="newsletter-email"
            type="email"
            name="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Email Address"
            disabled={status === "loading"}
            className="flex-grow bg-white/5 border border-white/10 rounded-full px-8 py-4 text-white font-montserrat focus:outline-none focus:border-[#9C6B3E] transition-colors"
          />

          <button
            type="submit"
            disabled={status === "loading"}
            className="bg-[#9C6B3E] text-white px-10 py-4 rounded-full text-xs font-bold tracking-widest uppercase hover:bg-[#2F4F3E] transition-all font-montserrat disabled:cursor-not-allowed disabled:opacity-60"
          >
            {status === "loading" ? "Subscribing..." : "Subscribe"}
          </button>
        </form>

        {message && (
          <p
            role="status"
            aria-live="polite"
            className={`mt-6 text-sm font-montserrat ${
              status === "success" ? "text-[#EFEAE2]" : "text-red-300"
            }`}
          >
            {message}
          </p>
        )}
      </div>
    </section>
  );
}
