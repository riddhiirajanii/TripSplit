import "./globals.css";
import type { Metadata } from "next";
export const metadata:Metadata={title:"TripSplit — trips together, settled simply",description:"Plan group trips, track shared expenses and settle up fairly."};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
