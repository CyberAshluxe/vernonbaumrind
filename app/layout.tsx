import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title:"Vernon E. Baumrind | Author of Deceit v. Deceit",
  description:"Explore the true story of courage, trust and resilience behind Deceit v. Deceit by Vernon E. Baumrind. Discover the books, author biography and reader connections.",
  icons:{icon:"/favicon.svg"},
  openGraph:{title:"Vernon E. Baumrind | Author",description:"When truth matters most. Discover Deceit v. Deceit.",type:"website",images:["/images/vernon-portrait.jpg"]}
};
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){
  return <html lang="en"><body>{children}</body></html>;
}
