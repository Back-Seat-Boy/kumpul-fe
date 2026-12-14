import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../api/axios";

// Never redirect a sign-in code to a URL supplied by the caller.
const production = "https://ngasocup.kumpul.site/test/submit/";
const previews = new Map([
  ["localhost", "http://localhost:8074/test/submit/"],
  ["127.0.0.1", "http://127.0.0.1:8074/test/submit/"],
]);

export function NgasoLoginPage() {
  const [params] = useSearchParams();
  const challenge = params.get("challenge");
  const preview = params.get("preview");
  const destination = preview === null ? production : previews.get(preview);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!destination || !/^[A-Za-z0-9_-]{43}$/.test(challenge ?? "")) {
      setError(true);
      return;
    }
    const controller = new AbortController();
    api.post("/api/auth/ngaso/code/", { challenge, preview: preview !== null }, { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) {
          window.location.replace(destination + "#code=" + encodeURIComponent(data.data.code));
        }
      })
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [challenge, destination, preview]);

  return (
    <main className="mx-auto max-w-md px-6 py-12 text-center" role="status">
      {error ? (
        <>
          <p>Gagal masuk ke Ngaso Cup. Pastikan akun Google sudah terverifikasi.</p>
          <a className="mt-4 inline-block underline" href={destination ?? production}>Kembali ke Ngaso Cup</a>
        </>
      ) : "Membuka Ngaso Cup…"}
    </main>
  );
}
