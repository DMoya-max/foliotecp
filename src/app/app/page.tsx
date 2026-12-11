"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AppIndexRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/app/paso-1");
  }, [router]);

  return (
    <div className="flex min-h-[50vh] items-center justify-center text-sm text-slate-500">
      Abriendo FolioTec Spatial Studio...
    </div>
  );
}
