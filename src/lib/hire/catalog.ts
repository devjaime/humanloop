import type { Comuna, Operator, Service, ServiceId } from "./types.ts";

// Every operator here is a demo profile. None of them is a real person.

export const SERVICES: Service[] = [
  {
    id: "presence",
    name: { en: "Presenter / spokesperson", es: "Presentador o vocero" },
    role: { en: "Presenter", es: "Presentación" },
    keywords: ["presentador", "animador", "evento", "lanzamiento", "vocer", "actor", "actriz", "maestro de ceremonia", "host", "launch", "event", "spokes", "presenter"],
    evidence: [
      { kind: "photo", label: { en: "On stage with the brand", es: "En el escenario con la marca" } },
      { kind: "document", label: { en: "Script delivered in full", es: "Guion completo presentado" } },
      { kind: "signature", label: { en: "Signed by the organiser", es: "Firma del organizador" } },
    ],
  },
  {
    id: "legal",
    name: { en: "Document signing and notary", es: "Firma y trámite notarial" },
    role: { en: "Lawyer", es: "Asesoría legal" },
    keywords: ["notar", "firma", "abogad", "contrato", "legaliz", "poder simple", "escritura", "lawyer", "sign", "contract", "legal", "deed"],
    evidence: [
      { kind: "photo", label: { en: "Identity checked in person", es: "Identidad verificada en persona" } },
      { kind: "signature", label: { en: "Document signed", es: "Documento firmado" } },
      { kind: "document", label: { en: "Notarised copy", es: "Copia con timbre notarial" } },
    ],
  },
  {
    id: "logistics",
    name: { en: "Pickup and delivery", es: "Retiro y entrega" },
    role: { en: "Courier", es: "Reparto" },
    keywords: ["entreg", "paquete", "envi", "retir", "despach", "compra", "encomienda", "courier", "deliver", "package", "parcel", "pick up", "pickup", "shop"],
    evidence: [
      { kind: "photo", label: { en: "Package picked up", es: "Paquete retirado" } },
      { kind: "photo", label: { en: "Delivered at the door", es: "Entregado en la puerta" } },
      { kind: "signature", label: { en: "Signed by the recipient", es: "Firma de quien recibe" } },
    ],
  },
  {
    id: "plumbing",
    name: { en: "Plumbing and gas repair", es: "Gasfitería y gas" },
    role: { en: "Plumber", es: "Gasfitería" },
    keywords: ["gasfit", "calefont", "filtra", "fuga", "gotea", "gotera", "caneria", "llave", "bano", "lavaplatos", "agua", "plumb", "leak", "boiler", "heater", "pipe", "faucet", "toilet", "sink", "tap"],
    evidence: [
      { kind: "photo", label: { en: "Fault located", es: "Falla localizada" } },
      { kind: "measure", label: { en: "Pressure holds at 2.1 bar", es: "Presión estable en 2,1 bar" } },
      { kind: "photo", label: { en: "Repair finished, no drip", es: "Reparación lista, sin goteo" } },
    ],
  },
  {
    id: "electrical",
    name: { en: "Certified electrical work", es: "Trabajo eléctrico certificado" },
    role: { en: "Electrician", es: "Electricidad" },
    keywords: ["electric", "enchufe", "luz", "luces", "tablero", "cortocircuito", "automatico", "lampara", "outlet", "breaker", "wiring", "socket", "light", "fuse"],
    evidence: [
      { kind: "photo", label: { en: "Panel inspected", es: "Tablero inspeccionado" } },
      { kind: "measure", label: { en: "221 V, earth leak 0 mA", es: "221 V, fuga a tierra 0 mA" } },
      { kind: "photo", label: { en: "Circuit restored", es: "Circuito restablecido" } },
    ],
  },
  {
    id: "errands",
    name: { en: "In-person errands", es: "Trámites presenciales" },
    role: { en: "Assistant", es: "Asistencia" },
    keywords: ["fila", "tramite", "registro civil", "banco", "municipalidad", "certificado", "queue", "line", "paperwork", "bank", "registry", "errand"],
    evidence: [
      { kind: "photo", label: { en: "Queue number taken", es: "Número de atención" } },
      { kind: "document", label: { en: "Form stamped", es: "Formulario timbrado" } },
      { kind: "document", label: { en: "Certificate in hand", es: "Certificado en mano" } },
    ],
  },
  {
    id: "translation",
    name: { en: "On-site interpreting", es: "Interpretación presencial" },
    role: { en: "Interpreter", es: "Interpretación" },
    keywords: ["interpret", "traduc", "translat", "ingles", "mandarin", "chino", "portugues", "frances", "chinese", "portuguese", "language"],
    evidence: [
      { kind: "photo", label: { en: "In the meeting room", es: "En la sala de reunión" } },
      { kind: "document", label: { en: "Bilingual minutes", es: "Minuta bilingüe" } },
      { kind: "signature", label: { en: "Both parties agree", es: "Conformidad de ambas partes" } },
    ],
  },
  {
    id: "visual",
    name: { en: "Photo and video shoot", es: "Sesión de foto y video" },
    role: { en: "Photographer", es: "Fotografía" },
    keywords: ["foto", "video", "grabar", "filmar", "photo", "film", "shoot", "camera"],
    evidence: [
      { kind: "photo", label: { en: "Set and lighting ready", es: "Set e iluminación listos" } },
      { kind: "photo", label: { en: "24 edited shots", es: "24 tomas editadas" } },
      { kind: "document", label: { en: "Image rights transferred", es: "Cesión de derechos" } },
    ],
  },
];

/** Approximate positions: the map is a sketch of Santiago, not a survey. */
export const COMUNAS: Comuna[] = [
  { id: "santiago", name: "Santiago Centro", x: 286, y: 222 },
  { id: "providencia", name: "Providencia", x: 372, y: 186 },
  { id: "nunoa", name: "Ñuñoa", x: 396, y: 248 },
  { id: "las-condes", name: "Las Condes", x: 478, y: 142 },
  { id: "vitacura", name: "Vitacura", x: 432, y: 98 },
  { id: "la-reina", name: "La Reina", x: 508, y: 218 },
  { id: "penalolen", name: "Peñalolén", x: 520, y: 286 },
  { id: "la-florida", name: "La Florida", x: 446, y: 350 },
  { id: "san-miguel", name: "San Miguel", x: 300, y: 306 },
  { id: "maipu", name: "Maipú", x: 118, y: 300 },
  { id: "pudahuel", name: "Pudahuel", x: 104, y: 186 },
  { id: "quilicura", name: "Quilicura", x: 196, y: 74 },
  { id: "recoleta", name: "Recoleta", x: 304, y: 132 },
  { id: "estacion-central", name: "Estación Central", x: 204, y: 244 },
];

const sec = { en: "SEC certified", es: "Certificación SEC" };

export const OPERATORS: Operator[] = [
  { id: "op-camila", name: "Camila R.", service: "presence", comuna: "providencia", rate: 120000, rating: 4.9, jobs: 84, credential: { en: "Professional actress", es: "Actriz profesional" }, look: { skin: "#e8b48f", hair: "#3a2218", style: "long", gear: "headset", shirt: "#ec4899" } },
  { id: "op-tomas", name: "Tomás V.", service: "presence", comuna: "san-miguel", rate: 85000, rating: 4.6, jobs: 41, credential: { en: "Radio host", es: "Locutor de radio" }, look: { skin: "#c98d63", hair: "#1c1512", style: "short", gear: "glasses", shirt: "#7c3aed", beard: true } },

  { id: "op-ignacia", name: "Ignacia M.", service: "legal", comuna: "santiago", rate: 65000, rating: 4.9, jobs: 212, credential: { en: "Lawyer, bar verified", es: "Abogada, título verificado" }, look: { skin: "#f0c6a4", hair: "#5b3a22", style: "bun", gear: "glasses", shirt: "#334155" } },
  { id: "op-rodrigo", name: "Rodrigo S.", service: "legal", comuna: "las-condes", rate: 90000, rating: 4.8, jobs: 167, credential: { en: "Lawyer, bar verified", es: "Abogado, título verificado" }, look: { skin: "#dca47c", hair: "#8a8f98", style: "short", gear: "none", shirt: "#1e3a5f" } },

  { id: "op-benja", name: "Benjamín A.", service: "logistics", comuna: "recoleta", rate: 12000, rating: 4.8, jobs: 903, credential: { en: "Bike courier, insured", es: "Ciclista con seguro" }, look: { skin: "#b87a50", hair: "#17110e", style: "curly", gear: "helmet", shirt: "#f59e0b" } },
  { id: "op-yasna", name: "Yasna P.", service: "logistics", comuna: "maipu", rate: 9000, rating: 4.7, jobs: 655, credential: { en: "Van driver, insured", es: "Furgón con seguro" }, look: { skin: "#d69a70", hair: "#2a1a14", style: "long", gear: "cap", shirt: "#ff6b35" } },
  { id: "op-matias", name: "Matías O.", service: "logistics", comuna: "nunoa", rate: 11000, rating: 4.5, jobs: 310, credential: { en: "Motorbike courier", es: "Motorista" }, look: { skin: "#e3ae86", hair: "#6b3f1d", style: "short", gear: "helmet", shirt: "#10b981" } },

  { id: "op-marisol", name: "Marisol C.", service: "plumbing", comuna: "nunoa", rate: 45000, rating: 4.9, jobs: 388, credential: sec, look: { skin: "#c88a5e", hair: "#1d1310", style: "bun", gear: "cap", shirt: "#0e7490" } },
  { id: "op-hector", name: "Héctor L.", service: "plumbing", comuna: "estacion-central", rate: 38000, rating: 4.7, jobs: 521, credential: sec, look: { skin: "#b9784c", hair: "#9aa0a8", style: "short", gear: "cap", shirt: "#1d4ed8", beard: true } },
  { id: "op-franco", name: "Franco D.", service: "plumbing", comuna: "la-florida", rate: 32000, rating: 4.4, jobs: 97, credential: sec, look: { skin: "#eabd98", hair: "#3d2616", style: "curly", gear: "none", shirt: "#475569" } },

  { id: "op-paula", name: "Paula G.", service: "electrical", comuna: "la-reina", rate: 52000, rating: 4.9, jobs: 274, credential: { en: "SEC class B", es: "SEC clase B" }, look: { skin: "#efc3a0", hair: "#a3562a", style: "long", gear: "helmet", shirt: "#f59e0b" } },
  { id: "op-luis", name: "Luis F.", service: "electrical", comuna: "san-miguel", rate: 42000, rating: 4.6, jobs: 198, credential: { en: "SEC class D", es: "SEC clase D" }, look: { skin: "#a96d44", hair: "#120d0b", style: "bald", gear: "helmet", shirt: "#ff6b35", beard: true } },

  { id: "op-rosa", name: "Rosa T.", service: "errands", comuna: "santiago", rate: 18000, rating: 4.9, jobs: 746, credential: { en: "Background checked", es: "Antecedentes verificados" }, look: { skin: "#d29b74", hair: "#b8bcc4", style: "curly", gear: "glasses", shirt: "#a78bfa" } },
  { id: "op-diego", name: "Diego N.", service: "errands", comuna: "providencia", rate: 22000, rating: 4.6, jobs: 133, credential: { en: "Background checked", es: "Antecedentes verificados" }, look: { skin: "#e9b892", hair: "#2b1b12", style: "short", gear: "none", shirt: "#0891b2" } },

  { id: "op-mei", name: "Mei L.", service: "translation", comuna: "las-condes", rate: 95000, rating: 5.0, jobs: 158, credential: { en: "ES / EN / Mandarin", es: "ES / EN / mandarín" }, look: { skin: "#f2cfae", hair: "#111318", style: "long", gear: "headset", shirt: "#be185d" } },
  { id: "op-andre", name: "André B.", service: "translation", comuna: "providencia", rate: 70000, rating: 4.7, jobs: 121, credential: { en: "ES / EN / Portuguese", es: "ES / EN / portugués" }, look: { skin: "#8d5a38", hair: "#14100e", style: "curly", gear: "headset", shirt: "#059669" } },

  { id: "op-sofia", name: "Sofía K.", service: "visual", comuna: "vitacura", rate: 110000, rating: 4.9, jobs: 230, credential: { en: "Verified portfolio", es: "Portafolio verificado" }, look: { skin: "#f1c9a8", hair: "#c9974f", style: "bun", gear: "none", shirt: "#18181b" } },
  { id: "op-nico", name: "Nicolás E.", service: "visual", comuna: "nunoa", rate: 78000, rating: 4.7, jobs: 146, credential: { en: "Verified portfolio", es: "Portafolio verificado" }, look: { skin: "#d7a27a", hair: "#37231a", style: "long", gear: "glasses", shirt: "#4338ca", beard: true } },
];

export const serviceById = (id: ServiceId): Service => SERVICES.find((s) => s.id === id)!;
export const operatorById = (id: string): Operator | undefined => OPERATORS.find((o) => o.id === id);
export const comunaById = (id: string): Comuna | undefined => COMUNAS.find((c) => c.id === id);
