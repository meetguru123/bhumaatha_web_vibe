import { Leaf } from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex">
      {/* Left panel — branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-green-800 text-white flex-col justify-between p-10">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/20">
            <Leaf className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold">Bhumaatha</span>
        </div>

        <div className="space-y-4">
          <blockquote className="text-2xl font-semibold leading-snug">
            &ldquo;The earth does not belong to us.
            <br />
            We belong to the earth.&rdquo;
          </blockquote>
          <p className="text-green-200 text-sm">
            A one stop solution for sustainable living, natural farming, organic
            produce and the community around it.
          </p>
        </div>

        <div className="text-green-300 text-xs">
          © {new Date().getFullYear()} Bhumaatha. All rights reserved.
        </div>
      </div>

      {/* Right panel — auth form */}
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-sm">{children}</div>
      </div>
    </div>
  );
}
