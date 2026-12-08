import { Instrument_Serif } from "next/font/google";
import "./fotografos.css";

const display = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-display" });

export default function FotografosLayout({ children }: { children: React.ReactNode }) {
  return <div className={display.variable}>{children}</div>;
}
