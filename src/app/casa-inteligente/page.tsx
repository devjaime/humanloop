import type { Metadata } from "next";
import SmartHomeExperience from "@/components/casa/SmartHomeExperience";

export const metadata: Metadata = {
  title: "Smart home configurator · Casa inteligente | HumanLoop",
  description:
    "Design your smart home room by room, simulate scenes and alarms, learn with tutorials and get an itemized quote with installation. In English and Spanish.",
  openGraph: {
    title: "Casa inteligente | HumanLoop",
    description: "Diseña tu casa inteligente antes de comprar: simulador interactivo, tutoriales y cotización con instalación.",
    type: "website",
    locale: "es_CL",
  },
};

export default function CasaInteligentePage() {
  return <SmartHomeExperience />;
}
