import { FormEvent, useRef, useState, useEffect } from "react";
import Webcam from "react-webcam";
import {
  crearVisita,
  decisionBadgeClass,
  getHistorialVisitante,
  guardarVisitaLocal,
  NuevaVisitaResponse,
  scraperCedula,
  uploadSnapshot,
  UploadSnapshotResponse,
  registrarSalida,
  validarCedulaEcuatoriana,
  scraperPlaca,
  getVisitaPorId,
} from "../api";
import { Html5QrcodeScanner } from "html5-qrcode";

interface LobbyScreenProps {
  user: any;
  onBack: () => void;
}

const initialForm = {
  cedula: "",
  nombre_visitante: "",
  empresa_proveedor: "",
  torre: "",
  departamento: "",
  placa: "",
  color_vehiculo: "",
  marca_vehiculo: "",
  motivo_visita: "",
};

const translations = {
  es: {
    title: "Garita Vehicular",
    logout: "Cerrar Sesión",
    registerTab: "Ingreso Vehicular",
    activeTab: "Vehículos Dentro",
    expectedTab: "Llegadas Esperadas",
    docType: "Tipo de Documento",
    docPlaceholder: "Número de documento",
    nationality: "Nacionalidad",
    national: "Nacional",
    foreigner: "Extranjero",
    countryOrigin: "País de Origen",
    plateLabel: "Placa del Vehículo",
    documentLabel: "Cédula Conductor",
    nameLabel: "Nombre Conductor",
    companyLabel: "Empresa / Proveedor",
    colorLabel: "Color del Vehículo",
    brandLabel: "Marca del Vehículo",
    occupantsLabel: "Cantidad de Personas (Total)",
    occupantsDesc: "Ocupantes en el auto (conductor + acompañantes)",
    towerLabel: "Torre Destino",
    deptLabel: "Departamento Destino",
    motiveLabel: "Motivo de visita",
    motivePlaceholder: "Describe el motivo de la visita o usa los accesos rápidos...",
    companionsLabel: "Acompañantes en el Vehículo",
    addCompanion: "Agregar Acompañante",
    faceCam: "📷 Cámara Rostro",
    idCam: "🪪 Cámara Cédula",
    captureFace: "Capturar Rostro",
    captureId: "Capturar Cédula",
    analyzeBtn: "Analizar",
    analyzing: "Analizando...",
    riskAnalysisTitle: "Análisis visual (Gemini)",
    submitBtn: "Registrar ingreso vehicular",
    submitting: "Evaluando riesgo...",
    activeVehiclesTitle: "Vehículos Actualmente Dentro de la Urbanización",
    noActiveVehicles: "No hay vehículos registrados dentro en este momento.",
    expectedVehiclesTitle: "Ingresos Vehiculares Esperados / Pre-Registros",
    noExpectedVehicles: "No hay ingresos esperados en este momento.",
    markExitBtn: "Registrar Salida (Checkout)",
    offlineBanner: "Modo Offline",
    offlineDesc: "Guardando registros localmente. Sincronización automática activa.",
    pendingSync: "registros pendientes de sincronizar",
    invalidChecksum: "Número de cédula inválido (dígito verificador incorrecto)",
    passbackError: "⚠️ El vehículo o conductor ya se encuentra dentro (Anti-passback)",
    searchPlaceholder: "Buscar por placa, cédula o nombre...",
    sriTitle: "Datos SRI / Registro Civil",
    activeStatus: "DENTRO",
    expectedStatus: "ESPERADO",
    networkSuccess: "Sincronizado correctamente.",
    invalidCompanionChecksum: "Cédula de acompañante inválida",
    colorSelector: "Seleccionar Color",
    motiveHelp: "Haz clic para añadir motivos",
    historyTitle: "🕒 Historial Conductor",
    historyHelp: "Auto-completar haciendo clic en una fila",
  },
  en: {
    title: "Gate Control",
    logout: "Log Out",
    registerTab: "Vehicle Entry",
    activeTab: "Vehicles Inside",
    expectedTab: "Expected Arrivals",
    docType: "Document Type",
    docPlaceholder: "Document number",
    nationality: "Nationality",
    national: "National",
    foreigner: "Foreigner",
    countryOrigin: "Country of Origin",
    plateLabel: "Vehicle Plate",
    documentLabel: "Driver ID",
    nameLabel: "Driver Name",
    companyLabel: "Company / Provider",
    colorLabel: "Vehicle Color",
    brandLabel: "Vehicle Brand",
    occupantsLabel: "Number of People (Total)",
    occupantsDesc: "Occupants in the car (driver + companions)",
    towerLabel: "Destination Tower",
    deptLabel: "Destination Department",
    motiveLabel: "Reason for visit",
    motivePlaceholder: "Describe the reason for the visit or use quick links...",
    companionsLabel: "Companions in the Vehicle",
    addCompanion: "Add Companion",
    faceCam: "📷 Face Camera",
    idCam: "🪪 ID Camera",
    captureFace: "Capture Face",
    captureId: "Capture ID",
    analyzeBtn: "Analyze",
    analyzing: "Analyzing...",
    riskAnalysisTitle: "Visual Analysis (Gemini)",
    submitBtn: "Register vehicle entry",
    submitting: "Evaluating risk...",
    activeVehiclesTitle: "Vehicles Currently Inside the Complex",
    noActiveVehicles: "No vehicles inside at the moment.",
    expectedVehiclesTitle: "Expected Vehicle Arrivals / Pre-registrations",
    noExpectedVehicles: "No expected arrivals at the moment.",
    markExitBtn: "Register Checkout",
    offlineBanner: "Offline Mode",
    offlineDesc: "Saving records locally. Auto-sync is active.",
    pendingSync: "records pending sync",
    invalidChecksum: "Invalid ID number (incorrect verification digit)",
    passbackError: "⚠️ Driver or vehicle is already inside (Anti-passback)",
    searchPlaceholder: "Search by plate, ID or name...",
    sriTitle: "SRI / Civil Registry Data",
    activeStatus: "INSIDE",
    expectedStatus: "EXPECTED",
    networkSuccess: "Synchronized successfully.",
    invalidCompanionChecksum: "Invalid companion ID number",
    colorSelector: "Select Color",
    motiveHelp: "Click to append reasons",
    historyTitle: "🕒 Driver History",
    historyHelp: "Auto-fill by clicking on a row",
  }
};

const coloresVehiculoOpts = [
  { label: "Blanco", class: "bg-white text-black border-slate-300" },
  { label: "Negro", class: "bg-black text-white border-white/20" },
  { label: "Gris", class: "bg-slate-500 text-white border-slate-400" },
  { label: "Rojo", class: "bg-rose-600 text-white border-rose-500" },
  { label: "Azul", class: "bg-blue-600 text-white border-blue-500" },
  { label: "Plateado", class: "bg-zinc-300 text-black border-zinc-400" },
  { label: "Otro", class: "bg-slate-900 text-slate-300 border-white/10" },
];

const motivosPredefinidos = [
  "Entrega / Courier",
  "Visita Social",
  "Mantenimiento Técnico",
  "Huésped Airbnb",
  "Mudanza / Carga",
];

const tipoVisitantesOpts = [
  { label: "Visitante", val: "Visitante" },
  { label: "Proveedor", val: "Proveedor" },
  { label: "Airbnb", val: "Airbnb" },
  { label: "Empleado", val: "Empleado de Servicio" },
  { label: "Residente", val: "Residente" },
];

export default function LobbyScreen({ user, onBack }: LobbyScreenProps) {
  const webcamRostroRef = useRef<Webcam>(null);
  const webcamCedulaRef = useRef<Webcam>(null);
  const esGaritaVehicular = String(user?.rol || "").includes("garita");

  const [lang, setLang] = useState<"es" | "en">("es");
  const t = translations[lang];

  const [activeScreen, setActiveScreen] = useState<"registro" | "activos" | "esperados">(
    esGaritaVehicular ? "esperados" : "registro",
  );

  // Offline states
  const [online, setOnline] = useState<boolean>(navigator.onLine);
  const [pendingSync, setPendingSync] = useState<any[]>([]);

  // Main Form state
  const [form, setForm] = useState(initialForm);
  const [tipoDocumento, setTipoDocumento] = useState<string>("Cedula");
  const [nacionalidad, setNacionalidad] = useState<string>("Nacional");
  const [paisOrigen, setPaisOrigen] = useState<string>("Ecuador");
  const [colorVehiculo, setColorVehiculo] = useState<string>("");

  const [fotoRostro, setFotoRostro] = useState<string | null>(null);
  const [fotoCedula, setFotoCedula] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [analizando, setAnalizando] = useState(false);
  const [buscandoCedula, setBuscandoCedula] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultado, setResultado] = useState<NuevaVisitaResponse | null>(null);
  const [analisisSnapshot, setAnalisisSnapshot] = useState<UploadSnapshotResponse | null>(null);

  // Webcams
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceIdRostro, setDeviceIdRostro] = useState<string>("");
  const [deviceIdCedula, setDeviceIdCedula] = useState<string>("");

  // History, active vehicles, expected arrivals
  const [historialPrevio, setHistorialPrevio] = useState<any[]>([]);
  const [cargandoHistorial, setCargandoHistorial] = useState(false);
  
  const [activeVehicles, setActiveVehicles] = useState<any[]>([]);
  const [cargandoActivos, setCargandoActivos] = useState(false);
  const [expectedArrivals, setExpectedArrivals] = useState<any[]>([]);
  const [cargandoEsperados, setCargandoEsperados] = useState(false);
  
  const [searchQuery, setSearchQuery] = useState("");

  // Companions count
  const [numPersonas, setNumPersonas] = useState<number>(1);
  const [acompanantesList, setAcompanantesList] = useState<any[]>([]);

  // Hikvision live preview state
  const [hikSnaps, setHikSnaps] = useState<any>(null);
  const [cargandoHik, setCargandoHik] = useState(false);

  const [tipoVisitante, setTipoVisitante] = useState<string>("Visitante");

  // QR Scanning and Discrepancy Verification States
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);
  const [showScanner, setShowScanner] = useState(false);
  const [buscandoVisita, setBuscandoVisita] = useState(false);
  const [visitaRegistradaOriginal, setVisitaRegistradaOriginal] = useState<any | null>(null);
  const [novedadesText, setNovedadesText] = useState("");
  const [buscandoPlaca, setBuscandoPlaca] = useState(false);

  // Auto discrepancy checker
  useEffect(() => {
    if (visitaRegistradaOriginal) {
      let disc = [];
      if (visitaRegistradaOriginal.placa && form.placa && visitaRegistradaOriginal.placa.toUpperCase() !== form.placa.toUpperCase()) {
        disc.push(`Placa discrepante (Registrada: ${visitaRegistradaOriginal.placa}, Observada: ${form.placa})`);
      }
      if (visitaRegistradaOriginal.color_vehiculo && colorVehiculo && visitaRegistradaOriginal.color_vehiculo.toLowerCase() !== colorVehiculo.toLowerCase()) {
        disc.push(`Color discrepante (Registrado: ${visitaRegistradaOriginal.color_vehiculo}, Observado: ${colorVehiculo})`);
      }
      if (visitaRegistradaOriginal.cantidad_personas && visitaRegistradaOriginal.cantidad_personas !== numPersonas) {
        disc.push(`Ocupantes discrepantes (Registrados: ${visitaRegistradaOriginal.cantidad_personas}, Observados: ${numPersonas})`);
      }
      setNovedadesText(disc.join(". "));
    } else {
      setNovedadesText("");
    }
  }, [visitaRegistradaOriginal, form.placa, colorVehiculo, numPersonas]);

  // Scanner initialization
  useEffect(() => {
    if (showScanner) {
      const timer = setTimeout(() => {
        const scanner = new Html5QrcodeScanner(
          "qr-reader",
          { fps: 10, qrbox: { width: 250, height: 250 } },
          false
        );
        scannerRef.current = scanner;
        scanner.render(
          async (decodedText) => {
            try {
              scanner.clear();
            } catch (err) {
              console.error(err);
            }
            scannerRef.current = null;
            setShowScanner(false);
            await handleQrScanned(decodedText);
          },
          () => {}
        );
      }, 200);
      return () => clearTimeout(timer);
    } else {
      if (scannerRef.current) {
        try {
          scannerRef.current.clear();
        } catch (err) {
          console.error(err);
        }
        scannerRef.current = null;
      }
    }
  }, [showScanner]);

  const handleQrScanned = async (visitaId: string) => {
    setBuscandoVisita(true);
    setError(null);
    try {
      const data = await getVisitaPorId(visitaId);
      if (data) {
        setForm({
          cedula: data.cedula || "",
          nombre_visitante: data.visitor_name || "",
          empresa_proveedor: data.empresa_proveedor || "",
          torre: data.torre || "",
          departamento: data.departamento || "",
          placa: data.placa || "",
          color_vehiculo: data.color_vehiculo || "",
          marca_vehiculo: data.marca_vehiculo || "",
          motivo_visita: data.motivo_visita || "",
        });
        if (data.tipo_visitante) {
          setTipoVisitante(data.tipo_visitante);
        }
        if (data.color_vehiculo) {
          setColorVehiculo(data.color_vehiculo);
        }
        if (data.cantidad_personas) {
          setNumPersonas(data.cantidad_personas);
        }
        setVisitaRegistradaOriginal(data);
      }
    } catch (err) {
      setError("Error al buscar visita por código QR: " + (err instanceof Error ? err.message : "Código no encontrado"));
    } finally {
      setBuscandoVisita(false);
    }
  };

  const consultarPlacaClick = async () => {
    const plc = form.placa.trim();
    if (!plc || plc.length < 3) return;
    setBuscandoPlaca(true);
    setError(null);
    try {
      const data = await scraperPlaca(plc);
      if (data) {
        if (data.propietario) {
          setForm((prev) => ({
            ...prev,
            nombre_visitante: prev.nombre_visitante || data.propietario || "",
            marca_vehiculo: prev.marca_vehiculo || data.marca || "",
          }));
        }
        if (data.color) {
          setColorVehiculo(data.color);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setBuscandoPlaca(false);
    }
  };

  const enviarIngresoConNovedades = async (motivoPersonalizado: string, nextEstado: string) => {
    setLoading(true);
    setError(null);
    setResultado(null);

    const payload: any = {
      cedula: form.cedula || undefined,
      nombre_visitante: form.nombre_visitante || undefined,
      empresa_proveedor: form.empresa_proveedor || "Invitado",
      torre: form.torre || undefined,
      departamento: form.departamento || undefined,
      placa: form.placa || undefined,
      color_vehiculo: colorVehiculo || undefined,
      marca_vehiculo: form.marca_vehiculo || undefined,
      motivo_visita: motivoPersonalizado,
      foto_rostro: fotoRostro ?? undefined,
      foto_cedula: fotoCedula ?? undefined,
      tipo_visitante: tipoVisitante,
      cantidad_personas: numPersonas,
      acompanantes: acompanantesList.length > 0 ? JSON.stringify(acompanantesList) : undefined,
      tipo_garita: getGateLabel(user.rol),
      usuario_guardia: user.nombre_completo,
      tipo_documento: tipoDocumento,
      nacionalidad: nacionalidad,
      pais_origen: paisOrigen,
      estado: nextEstado,
    };

    try {
      const response = await crearVisita(payload);
      guardarVisitaLocal(response, {
        nombre: form.nombre_visitante || form.empresa_proveedor,
      });
      setResultado(response);
      resetFormFields();
      setVisitaRegistradaOriginal(null);
      setNovedadesText("");
      cargarListas();
    } catch (err: any) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setLoading(false);
    }
  };

  const handleAprobarVerificacion = async () => {
    const finalMotivo = form.motivo_visita + (novedadesText ? ` [Novedades: ${novedadesText}]` : "");
    await enviarIngresoConNovedades(finalMotivo, "dentro");
  };

  const handleSolicitarAutorizacion = async () => {
    alert(`⚠️ INGRESO EN ESPERA: Se ha enviado una solicitud de autorización de ingreso a la Torre ${form.torre} Depto ${form.departamento} debido a discrepancias. Novedad registrada: "${novedadesText || 'Ninguna'}"`);
    await enviarIngresoConNovedades(form.motivo_visita + ` [RECHAZADO/ESCALADO: ${novedadesText}]`, "esperado");
  };

  const getGateLabel = (rol: string) => {
    if (rol === "guardia_garita_entrada") return "Garita de Entrada Vehicular";
    if (rol === "guardia_garita_salida") return "Garita de Salida Vehicular";
    return "Garita Vehicular";
  };

  useEffect(() => {
    const handleOnline = () => {
      setOnline(true);
      syncPendingVisits();
      cargarListas();
    };
    const handleOffline = () => setOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    const saved = localStorage.getItem("vigilos_pending_sync");
    if (saved) {
      try {
        setPendingSync(JSON.parse(saved));
      } catch {
        // ignore
      }
    }

    navigator.mediaDevices.enumerateDevices().then((deviceList) => {
      const videoDevs = deviceList.filter((d) => d.kind === "videoinput");
      setDevices(videoDevs);
      if (videoDevs.length > 0) {
        setDeviceIdRostro(videoDevs[0].deviceId);
        if (videoDevs.length > 1) {
          setDeviceIdCedula(videoDevs[1].deviceId);
        } else {
          setDeviceIdCedula(videoDevs[0].deviceId);
        }
      }
    });

    cargarListas();
    fetchHikvisionSnaps();

    const timer = setInterval(() => {
      fetchHikvisionSnaps();
    }, 10000);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      clearInterval(timer);
    };
  }, []);

  // Sync companions list count
  useEffect(() => {
    const numAcomp = Math.max(0, numPersonas - 1);
    if (numAcomp > acompanantesList.length) {
      const diff = numAcomp - acompanantesList.length;
      const extra = Array.from({ length: diff }, () => ({
        nombre: "",
        cedula: "",
        tipo_documento: "Cedula",
        nacionalidad: "Nacional",
        pais_origen: "Ecuador"
      }));
      setAcompanantesList([...acompanantesList, ...extra]);
    } else if (numAcomp < acompanantesList.length) {
      setAcompanantesList(acompanantesList.slice(0, numAcomp));
    }
  }, [numPersonas]);

  const fetchHikvisionSnaps = async () => {
    setCargandoHik(true);
    try {
      const resp = await fetch("http://localhost:8080/snapshots");
      if (resp.ok) {
        const data = await resp.json();
        setHikSnaps(data);
      }
    } catch {
      // Ignore bridge errors silently
    } finally {
      setCargandoHik(false);
    }
  };

  const syncPendingVisits = async () => {
    const saved = localStorage.getItem("vigilos_pending_sync");
    if (!saved) return;
    try {
      const list = JSON.parse(saved);
      if (!Array.isArray(list) || list.length === 0) return;
      const remaining = [];
      for (const item of list) {
        try {
          await crearVisita(item.payload);
        } catch {
          remaining.push(item);
        }
      }
      localStorage.setItem("vigilos_pending_sync", JSON.stringify(remaining));
      setPendingSync(remaining);
      cargarListas();
    } catch (e) {
      console.error(e);
    }
  };

  const cargarListas = async () => {
    if (!navigator.onLine) return;
    setCargandoActivos(true);
    setCargandoEsperados(true);
    try {
      const resp = await fetch(`${import.meta.env.VITE_API_BASE_URL ?? "https://vigilos-backend-818041355855.us-central1.run.app"}/api/v1/visita/historial`);
      if (resp.ok) {
        const data = await resp.json();
        const inside = data.filter((v: any) => v.estado === "dentro" && v.placa);
        setActiveVehicles(inside);

        const expected = data.filter((v: any) => v.estado === "dentro" && !v.placa && v.tipo_visitante !== "Residente");
        setExpectedArrivals(expected);
      }
    } catch (err) {
      console.error("Error al cargar listas:", err);
    } finally {
      setCargandoActivos(false);
      setCargandoEsperados(false);
    }
  };

  const handleMarcarSalida = async (visitaId: string) => {
    setError(null);
    try {
      await registrarSalida(visitaId);
      cargarListas();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    }
  };

  const fetchHistorial = async (cedulaVal: string) => {
    if (!cedulaVal || cedulaVal.length < 5) return;
    setCargandoHistorial(true);
    try {
      const data = await getHistorialVisitante(cedulaVal);
      setHistorialPrevio(data);
    } catch (err) {
      console.error("Error al obtener historial:", err);
    } finally {
      setCargandoHistorial(false);
    }
  };

  const capturarRostro = () => {
    const shot = webcamRostroRef.current?.getScreenshot();
    if (shot) setFotoRostro(shot);
  };

  const capturarCedula = () => {
    const shot = webcamCedulaRef.current?.getScreenshot();
    if (shot) setFotoCedula(shot);
  };

  const analizarCaptura = async () => {
    if (!fotoRostro) {
      setError(lang === "es" ? "Primero toma una foto del rostro" : "First take a face photo");
      return;
    }
    setAnalizando(true);
    setError(null);
    try {
      const data = await uploadSnapshot(fotoRostro, "door_terminal");
      setAnalisisSnapshot(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setAnalizando(false);
    }
  };

  const handleRepetirVisita = (h: any) => {
    setForm((prev) => ({
      ...prev,
      torre: h.torre || "",
      departamento: h.departamento || "",
      motivo_visita: h.motivo_visita || "",
      placa: h.placa || prev.placa,
    }));
  };

  const handleCompanionChange = (idx: number, field: string, val: string) => {
    const updated = [...acompanantesList];
    updated[idx][field] = val;
    setAcompanantesList(updated);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setResultado(null);

    // 1. Verify Driver Checksum
    const isEcuatoriano = tipoDocumento === "Cedula" || (tipoDocumento === "Licencia" && nacionalidad === "Nacional");
    if (isEcuatoriano && form.cedula) {
      if (!validarCedulaEcuatoriana(form.cedula)) {
        setError(t.invalidChecksum);
        setLoading(false);
        return;
      }
    }

    // Verify Companions Checksum
    for (const acomp of acompanantesList) {
      const aEcu = acomp.tipo_documento === "Cedula" || (acomp.tipo_documento === "Licencia" && acomp.nacionalidad === "Nacional");
      if (aEcu && acomp.cedula) {
        if (!validarCedulaEcuatoriana(acomp.cedula)) {
          setError(`${t.invalidCompanionChecksum}: ${acomp.nombre || acomp.cedula}`);
          setLoading(false);
          return;
        }
      }
    }

    // 2. Fetch snaps from hardware bridge locally
    let snapsPayload = null;
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000);
      const snapResp = await fetch("http://localhost:8080/snapshots", { signal: controller.signal });
      clearTimeout(timeoutId);
      if (snapResp.ok) {
        snapsPayload = await snapResp.json();
      }
    } catch {
      // fallback silently
    }

    const payload: any = {
      cedula: form.cedula || undefined,
      nombre_visitante: form.nombre_visitante || undefined,
      empresa_proveedor: form.empresa_proveedor,
      torre: form.torre || undefined,
      departamento: form.departamento || undefined,
      placa: form.placa || undefined,
      color_vehiculo: colorVehiculo || undefined,
      marca_vehiculo: form.marca_vehiculo || undefined,
      motivo_visita: form.motivo_visita || undefined,
      foto_rostro: fotoRostro ?? undefined,
      foto_cedula: fotoCedula ?? undefined,

      tipo_visitante: tipoVisitante,
      cantidad_personas: numPersonas,
      acompanantes: acompanantesList.length > 0 ? JSON.stringify(acompanantesList) : undefined,
      tipo_garita: getGateLabel(user.rol),
      usuario_guardia: user.nombre_completo,
      hardware_snapshots: snapsPayload || undefined,
      tipo_documento: tipoDocumento,
      nacionalidad: nacionalidad,
      pais_origen: paisOrigen,
    };

    // Offline Mode block
    if (!online) {
      const localId = crypto.randomUUID();
      const payloadOffline: any = {
        cedula: form.cedula,
        empresa_proveedor: form.empresa_proveedor,
        score: 0,
        decision: "acceso",
        reporte_guardia: lang === "es" ? "Ingreso registrado en modo Offline (Vehicular)." : "Entry registered in Offline Mode (Vehicular).",
        tipo_visitante: tipoVisitante,
        tipo_garita: getGateLabel(user.rol),
        usuario_guardia: user.nombre_completo,
        acompanantes: payload.acompanantes,
        placa: form.placa,
        color_vehiculo: colorVehiculo,
        risk_card: {
          visita_id: localId,
          timestamp: new Date().toISOString(),
          score_riesgo: 0,
          nivel: "bajo",
          color: "verde",
          decision: "acceso",
          reporte_guardia: lang === "es" ? "Ingreso registrado en modo Offline. Pendiente de sincronización." : "Entry registered in Offline Mode. Pending sync.",
          visitante: {
            cedula_mascarada: form.cedula ? `******${form.cedula.slice(-4)}` : null,
            empresa_proveedor: form.empresa_proveedor,
            torre: form.torre,
            departamento: form.departamento,
            placa: form.placa,
            motivo_visita: form.motivo_visita,
          },
          supervision_humana_requerida: false,
        },
        detalle: {
          sri: { visitor_name: form.nombre_visitante || "Conductor (Offline)", company: form.empresa_proveedor, estado_contribuyente: "OFFLINE" }
        }
      };

      const newQueue = [...pendingSync, { id: localId, payload }];
      localStorage.setItem("vigilos_pending_sync", JSON.stringify(newQueue));
      setPendingSync(newQueue);

      guardarVisitaLocal(payloadOffline, { nombre: form.nombre_visitante || form.empresa_proveedor });
      setResultado(payloadOffline);
      resetFormFields();
      setLoading(false);
      return;
    }

    try {
      const response = await crearVisita(payload);
      guardarVisitaLocal(response, {
        nombre: form.nombre_visitante || form.empresa_proveedor,
      });
      setResultado(response);
      resetFormFields();
      cargarListas();
    } catch (err: any) {
      if (err.message && err.message.includes("ya se encuentra dentro")) {
        setError(t.passbackError);
      } else {
        setError(err instanceof Error ? err.message : "Error");
      }
    } finally {
      setLoading(false);
    }
  };

  const resetFormFields = () => {
    setForm(initialForm);
    setFotoRostro(null);
    setFotoCedula(null);
    setAnalisisSnapshot(null);
    setHistorialPrevio([]);
    setAcompanantesList([]);
    setTipoVisitante("Visitante");
    setColorVehiculo("");
    setNumPersonas(1);
  };

  const consultarCedulaClick = async () => {
    const ced = form.cedula.trim();
    if (!ced || ced.length < 5) return;
    setBuscandoCedula(true);
    setError(null);
    try {
      const data = await scraperCedula(ced);
      setForm((prev) => ({
        ...prev,
        nombre_visitante: prev.nombre_visitante || data.visitor_name || "",
        empresa_proveedor: prev.empresa_proveedor || data.company || "",
      }));
      await fetchHistorial(ced);
    } catch {
      await fetchHistorial(ced);
    } finally {
      setBuscandoCedula(false);
    }
  };

  const handleDepartamentoChange = (val: string) => {
    const prefix = form.torre === "Bellini I" ? "T1" : form.torre === "Bellini II" ? "T2" : "";
    if (prefix) {
      let digits = val;
      if (val.toUpperCase().startsWith(prefix)) {
        digits = val.slice(prefix.length);
      } else if (val.toUpperCase().startsWith("T")) {
        digits = val.slice(1);
        if (digits.startsWith("1") || digits.startsWith("2")) {
          digits = digits.slice(1);
        }
      }
      digits = digits.replace(/[^\d]/g, "");
      setForm((prev) => ({ ...prev, departamento: prefix + digits }));
    } else {
      let cleaned = val.toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (cleaned.startsWith("T1") || cleaned.startsWith("T2")) {
        const pref = cleaned.slice(0, 2);
        const digits = cleaned.slice(2).replace(/[^\d]/g, "");
        setForm((prev) => ({
          ...prev,
          torre: pref === "T1" ? "Bellini I" : "Bellini II",
          departamento: pref + digits
        }));
      } else {
        setForm((prev) => ({ ...prev, departamento: cleaned }));
      }
    }
  };

  const handleQuickMotive = (motivo: string) => {
    const prev = form.motivo_visita ? form.motivo_visita.trim() : "";
    const updated = prev ? `${prev}, ${motivo}` : motivo;
    setForm({ ...form, motivo_visita: updated });
  };

  const filteredActiveVehicles = activeVehicles.filter(v => {
    const q = searchQuery.toLowerCase();
    return (
      (v.placa && v.placa.toLowerCase().includes(q)) ||
      (v.cedula && v.cedula.toLowerCase().includes(q)) ||
      (v.visitor_name && v.visitor_name.toLowerCase().includes(q))
    );
  });

  const filteredExpectedArrivals = expectedArrivals.filter(v => {
    const q = searchQuery.toLowerCase();
    return (
      (v.cedula && v.cedula.toLowerCase().includes(q)) ||
      (v.visitor_name && v.visitor_name.toLowerCase().includes(q))
    );
  });

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col">
      {/* Offline Banner */}
      {!online && (
        <div className="bg-rose-600 px-4 py-2 text-center text-xs font-bold flex items-center justify-center gap-2 animate-pulse z-40">
          <span>⚠️ {t.offlineBanner}</span>
          <span>·</span>
          <span>{t.offlineDesc}</span>
          {pendingSync.length > 0 && (
            <span className="bg-black/30 px-2 py-0.5 rounded text-[10px]">
              {pendingSync.length} {t.pendingSync}
            </span>
          )}
        </div>
      )}

      {esGaritaVehicular && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 px-4 py-2 text-center text-xs text-amber-100 max-w-5xl mx-auto w-full">
          <strong>Garita vehicular:</strong> el QR lo genera recepción/residente en lobby.
          Escanea el pase, valida placa/color/ocupantes y aprueba el ingreso (no registres desde cero).
        </div>
      )}

      <header className="border-b border-white/10 px-4 py-4 flex flex-wrap items-center justify-between max-w-5xl w-full mx-auto gap-4">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-sky-400 font-semibold">
            Modo: {getGateLabel(user.rol)} · LPR ACTIVE
          </p>
          <h1 className="text-xl font-bold">{t.title}: {user.nombre_completo}</h1>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-slate-900 border border-white/10 rounded-full p-0.5">
            <button
              onClick={() => setLang("es")}
              className={`px-2 py-0.5 rounded-full text-xs font-bold transition-all ${lang === "es" ? "bg-sky-600 text-white" : "text-slate-400"}`}
            >
              ES
            </button>
            <button
              onClick={() => setLang("en")}
              className={`px-2 py-0.5 rounded-full text-xs font-bold transition-all ${lang === "en" ? "bg-sky-600 text-white" : "text-slate-400"}`}
            >
              EN
            </button>
          </div>

          <button
            type="button"
            onClick={onBack}
            className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-300 hover:bg-white/5 transition-colors"
          >
            {t.logout}
          </button>
        </div>
      </header>

      {/* Tabs */}
      <div className="max-w-5xl w-full mx-auto px-4 mt-4">
        <div className="flex border-b border-white/10">
          <button
            onClick={() => setActiveScreen("registro")}
            className={`py-2 px-4 font-bold text-sm border-b-2 transition-all ${activeScreen === "registro" ? "border-sky-500 text-sky-400" : "border-transparent text-slate-400 hover:text-slate-200"}`}
          >
            {t.registerTab}
          </button>
          <button
            onClick={() => {
              setActiveScreen("activos");
              cargarListas();
            }}
            className={`py-2 px-4 font-bold text-sm border-b-2 transition-all flex items-center gap-2 ${activeScreen === "activos" ? "border-sky-500 text-sky-400" : "border-transparent text-slate-400 hover:text-slate-200"}`}
          >
            <span>{t.activeTab}</span>
            {activeVehicles.length > 0 && (
              <span className="bg-sky-500/25 border border-sky-500/40 text-sky-300 text-[10px] px-1.5 py-0.5 rounded-full font-extrabold">
                {activeVehicles.length}
              </span>
            )}
          </button>
          <button
            onClick={() => {
              setActiveScreen("esperados");
              cargarListas();
            }}
            className={`py-2 px-4 font-bold text-sm border-b-2 transition-all flex items-center gap-2 ${activeScreen === "esperados" ? "border-sky-500 text-sky-400" : "border-transparent text-slate-400 hover:text-slate-200"}`}
          >
            <span>{t.expectedTab}</span>
            {expectedArrivals.length > 0 && (
              <span className="bg-amber-500/25 border border-amber-500/40 text-amber-300 text-[10px] px-1.5 py-0.5 rounded-full font-extrabold">
                {expectedArrivals.length}
              </span>
            )}
          </button>
        </div>
      </div>

      <main className="max-w-5xl w-full mx-auto p-4 space-y-6 flex-1">
        {activeScreen === "registro" ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Form */}
            <div className="lg:col-span-2 space-y-6">
              <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-white/10 bg-white/5 p-5">
                {/* Visitor Type */}
                <div>
                  <label className="block text-xs uppercase tracking-wider text-slate-400 mb-2 font-bold">{t.registerTab}</label>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {tipoVisitantesOpts.map((opt) => (
                      <button
                        key={opt.val}
                        type="button"
                        onClick={() => setTipoVisitante(opt.val)}
                        className={`py-2 px-1.5 rounded-xl text-[11px] font-bold transition-all border ${
                          tipoVisitante === opt.val
                            ? "bg-sky-600 border-sky-500 text-white shadow-lg"
                            : "bg-slate-900 border-white/10 text-slate-400 hover:bg-slate-800"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* QR Scanner button */}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowScanner(true)}
                    className="flex-1 py-3 px-4 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg flex items-center justify-center gap-2 border border-indigo-500/25 cursor-pointer transition-all"
                  >
                    <span>📷</span> Escanear Pase QR de Invitado
                  </button>
                </div>

                {/* Driver / Vehicle data */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1 font-semibold">
                      {t.plateLabel} *
                    </label>
                    <div className="flex gap-1">
                      <input
                        type="text"
                        value={form.placa}
                        onChange={(e) => setForm({ ...form, placa: e.target.value.toUpperCase() })}
                        placeholder="GYE-1234"
                        required
                        className="flex-1 rounded-xl border border-white/10 bg-slate-900 px-2.5 py-2 text-xs outline-none text-white min-w-0"
                      />
                      <button
                        type="button"
                        onClick={consultarPlacaClick}
                        disabled={buscandoPlaca}
                        className="bg-sky-600 hover:bg-sky-500 px-2.5 rounded-xl text-xs font-bold text-white border border-sky-500 disabled:opacity-50 h-[38px] flex items-center justify-center"
                      >
                        {buscandoPlaca ? "..." : "🔍"}
                      </button>
                    </div>
                  </div>

                  {/* Document selector */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-1">
                      <label className="block text-xs text-slate-400 mb-1 font-semibold">{t.docType}</label>
                      <select
                        value={tipoDocumento}
                        onChange={(e) => setTipoDocumento(e.target.value)}
                        className="w-full rounded-xl border border-white/10 bg-slate-900 px-2 py-2 text-xs outline-none text-white h-[38px]"
                      >
                        <option value="Cedula">Cédula</option>
                        <option value="Pasaporte">Pasaporte</option>
                        <option value="Licencia">Licencia</option>
                      </select>
                    </div>

                    <div className="col-span-2">
                      <label className="block text-xs text-slate-400 mb-1 font-semibold">{t.documentLabel}</label>
                      <div className="flex gap-1">
                        <input
                          type="text"
                          value={form.cedula}
                          onChange={(e) => setForm({ ...form, cedula: e.target.value.replace(/[^\w]/g, "") })}
                          placeholder={t.docPlaceholder}
                          className="flex-1 rounded-xl border border-white/10 bg-slate-900 px-2.5 py-2 text-xs outline-none text-white min-w-0"
                        />
                        <button
                          type="button"
                          onClick={consultarCedulaClick}
                          className="bg-sky-600 hover:bg-sky-500 px-2 rounded-xl text-xs font-bold text-white border border-sky-500"
                        >
                          🔍
                        </button>
                      </div>
                    </div>
                  </div>

                  <Field
                    label={t.nameLabel}
                    value={form.nombre_visitante}
                    onChange={(v) => setForm({ ...form, nombre_visitante: v })}
                    placeholder="Carlos Andrade"
                  />

                  <Field
                    label={t.companyLabel}
                    value={form.empresa_proveedor}
                    onChange={(v) => setForm({ ...form, empresa_proveedor: v })}
                    placeholder="ACME S.A."
                    required
                  />

                  <Field
                    label={t.brandLabel}
                    value={form.marca_vehiculo}
                    onChange={(v) => setForm({ ...form, marca_vehiculo: v })}
                    placeholder="Chevrolet"
                  />

                  {/* Nationality & Country panel */}
                  <div className="grid grid-cols-2 gap-2 bg-slate-900/60 p-3 rounded-xl border border-white/5">
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-0.5">{t.nationality}</label>
                      <select
                        value={nacionalidad}
                        onChange={(e) => {
                          const n = e.target.value;
                          setNacionalidad(n);
                          if (n === "Nacional") setPaisOrigen("Ecuador");
                        }}
                        className="w-full rounded bg-slate-950 border border-white/10 px-2 py-1 text-xs text-white"
                      >
                        <option value="Nacional">{t.national}</option>
                        <option value="Extranjero">{t.foreigner}</option>
                      </select>
                    </div>

                    {nacionalidad === "Extranjero" ? (
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-0.5">{t.countryOrigin}</label>
                        <input
                          type="text"
                          value={paisOrigen}
                          onChange={(e) => setPaisOrigen(e.target.value)}
                          placeholder="Colombia"
                          className="w-full rounded bg-slate-950 border border-white/10 px-2 py-1 text-xs text-white"
                        />
                      </div>
                    ) : (
                      <div className="opacity-40">
                        <label className="block text-[10px] text-slate-400 mb-0.5">{t.countryOrigin}</label>
                        <input
                          type="text"
                          disabled
                          value="Ecuador"
                          className="w-full rounded bg-slate-950 border border-white/10 px-2 py-1 text-xs text-slate-400"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Color Selector */}
                <div>
                  <label className="block text-xs uppercase tracking-wider text-slate-400 mb-2 font-bold">{t.colorLabel}</label>
                  <div className="flex flex-wrap gap-2">
                    {coloresVehiculoOpts.map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setColorVehiculo(opt.label)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all ${opt.class} ${
                          colorVehiculo === opt.label ? "ring-2 ring-sky-500 scale-105" : "opacity-70"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Occupants count & details */}
                <div className="rounded-xl border border-white/10 bg-slate-900/40 p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-slate-200 block">{t.occupantsLabel}</span>
                      <span className="text-[10px] text-slate-400">{t.occupantsDesc}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        disabled={numPersonas <= 1}
                        onClick={() => setNumPersonas(numPersonas - 1)}
                        className="w-8 h-8 rounded-full border border-white/10 bg-slate-950 flex items-center justify-center font-bold text-slate-300 disabled:opacity-30"
                      >
                        -
                      </button>
                      <span className="text-xs font-bold w-4 text-center">{numPersonas}</span>
                      <button
                        type="button"
                        disabled={numPersonas >= 5}
                        onClick={() => setNumPersonas(numPersonas + 1)}
                        className="w-8 h-8 rounded-full border border-white/10 bg-slate-950 flex items-center justify-center font-bold text-slate-300 disabled:opacity-30"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {acompanantesList.length > 0 && (
                    <div className="space-y-3 border-t border-white/5 pt-3">
                      <p className="text-xs font-bold text-slate-300">{t.companionsLabel}</p>
                      {acompanantesList.map((acomp, idx) => (
                        <div key={idx} className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-slate-950/40 p-3 rounded-xl border border-white/5">
                          <div className="space-y-2">
                            <div className="grid grid-cols-2 gap-1">
                              <div>
                                <label className="block text-[9px] text-slate-400 mb-0.5">Tipo Doc</label>
                                <select
                                  value={acomp.tipo_documento}
                                  onChange={(e) => handleCompanionChange(idx, "tipo_documento", e.target.value)}
                                  className="w-full rounded bg-slate-900 border border-white/10 px-1 py-0.5 text-[10px] text-white"
                                >
                                  <option value="Cedula">Cédula</option>
                                  <option value="Pasaporte">Pasaporte</option>
                                  <option value="Licencia">Licencia</option>
                                </select>
                              </div>
                              <div>
                                <label className="block text-[9px] text-slate-400 mb-0.5">Nac.</label>
                                <select
                                  value={acomp.nacionalidad}
                                  onChange={(e) => {
                                    const n = e.target.value;
                                    handleCompanionChange(idx, "nacionalidad", n);
                                    if (n === "Nacional") handleCompanionChange(idx, "pais_origen", "Ecuador");
                                  }}
                                  className="w-full rounded bg-slate-900 border border-white/10 px-1 py-0.5 text-[10px] text-white"
                                >
                                  <option value="Nacional font-bold">Nac</option>
                                  <option value="Extranjero font-bold">Ext</option>
                                </select>
                              </div>
                            </div>

                            <div>
                              <label className="block text-[9px] text-slate-400 mb-0.5">Documento</label>
                              <input
                                type="text"
                                required
                                value={acomp.cedula}
                                onChange={(e) => handleCompanionChange(idx, "cedula", e.target.value.replace(/[^\w]/g, ""))}
                                placeholder="0912345678"
                                className="w-full rounded bg-slate-900 border border-white/10 px-2 py-1 text-xs text-white outline-none"
                              />
                            </div>
                          </div>

                          <div className="space-y-2">
                            <div>
                              <label className="block text-[9px] text-slate-400 mb-0.5">Nombre Completo</label>
                              <input
                                type="text"
                                required
                                value={acomp.nombre}
                                onChange={(e) => handleCompanionChange(idx, "nombre", e.target.value)}
                                placeholder="Juan Pérez"
                                className="w-full rounded bg-slate-900 border border-white/10 px-2 py-1 text-xs text-white outline-none"
                              />
                            </div>

                            {acomp.nacionalidad === "Extranjero" && (
                              <div>
                                <label className="block text-[9px] text-slate-400 mb-0.5">País Origen</label>
                                <input
                                  type="text"
                                  value={acomp.pais_origen}
                                  onChange={(e) => handleCompanionChange(idx, "pais_origen", e.target.value)}
                                  placeholder="Ej. Venezuela"
                                  className="w-full rounded bg-slate-900 border border-white/10 px-2 py-1 text-xs text-white outline-none"
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Torre & Dept */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1 font-semibold">{t.towerLabel}</label>
                    <select
                      value={form.torre}
                      onChange={(e) => {
                        const newTorre = e.target.value;
                        const prefix = newTorre === "Bellini I" ? "T1" : newTorre === "Bellini II" ? "T2" : "";
                        const currentDigits = form.departamento.replace(/^(T1|T2)/i, "").replace(/[^\d]/g, "");
                        setForm({
                          ...form,
                          torre: newTorre,
                          departamento: prefix ? (prefix + currentDigits) : currentDigits
                        });
                      }}
                      className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs outline-none focus:border-sky-500 text-white h-[38px]"
                    >
                      <option value="">...</option>
                      <option value="Bellini I">Bellini I</option>
                      <option value="Bellini II">Bellini II</option>
                    </select>
                  </div>
                  <Field
                    label={t.deptLabel}
                    value={form.departamento}
                    onChange={handleDepartamentoChange}
                    placeholder={form.torre === "Bellini I" ? "T1204" : form.torre === "Bellini II" ? "T2302" : "Depto"}
                  />
                </div>

                {/* Motive & Predefined Motives */}
                <div>
                  <label className="block text-xs text-slate-400 mb-1 font-semibold">{t.motiveLabel}</label>
                  <textarea
                    value={form.motivo_visita}
                    onChange={(e) => setForm({ ...form, motivo_visita: e.target.value })}
                    rows={2}
                    className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs outline-none focus:border-sky-500 text-white"
                    placeholder={t.motivePlaceholder}
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {motivosPredefinidos.map((motivo) => (
                      <button
                        key={motivo}
                        type="button"
                        onClick={() => handleQuickMotive(motivo)}
                        className="text-[10px] bg-slate-900 hover:bg-slate-800 text-slate-400 border border-white/5 rounded-full px-2.5 py-1 transition-colors"
                      >
                        + {motivo}
                      </button>
                    ))}
                  </div>
                </div>

                {/* History list */}
                {cargandoHistorial && (
                  <p className="text-xs text-sky-400 bg-sky-500/10 border border-sky-500/20 rounded-xl px-3 py-2 animate-pulse">
                    Cargando historial...
                  </p>
                )}

                {historialPrevio.length > 0 && (
                  <div className="rounded-xl border border-sky-500/25 bg-sky-950/20 p-4 space-y-3">
                    <div className="flex items-center justify-between border-b border-white/5 pb-2">
                      <div>
                        <h3 className="text-xs font-bold text-sky-300">{lang === "es" ? "🕒 Historial Conductor" : "🕒 Driver History"}</h3>
                        <p className="text-[9px] text-slate-400 mt-0.5">{t.historyHelp}</p>
                      </div>
                    </div>

                    <div className="grid gap-2 sm:grid-cols-3">
                      {historialPrevio.slice(0, 3).map((h, idx) => {
                        const dateStr = new Date(h.timestamp).toLocaleString("es-EC", {
                          day: "2-digit",
                          month: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit"
                        });
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleRepetirVisita(h)}
                            className="text-left rounded-lg bg-slate-900/60 p-2 border border-white/5 space-y-1 text-[10px] hover:border-sky-500 transition-all text-white"
                          >
                            <div className="flex items-center justify-between font-bold">
                              <span>T: {h.torre} · Dept: {h.departamento}</span>
                              <span className={`text-[8px] px-1 rounded uppercase ${h.decision === "acceso" ? "bg-emerald-500/10 text-emerald-400" : "bg-rose-500/10 text-rose-400"}`}>
                                {h.decision}
                              </span>
                            </div>
                            {h.placa && <p className="text-[9px] text-slate-400 font-mono">{h.placa}</p>}
                            <p className="text-slate-400 line-clamp-1">{h.motivo_visita || "S/M"}</p>
                            <div className="text-[8px] text-slate-500 pt-1 border-t border-white/5">{dateStr}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Webcams */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-xl overflow-hidden border border-white/10 bg-black p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400">{t.faceCam}</span>
                      {devices.length > 1 && (
                        <select
                          value={deviceIdRostro}
                          onChange={(e) => setDeviceIdRostro(e.target.value)}
                          className="text-[9px] bg-slate-900 border border-white/10 rounded px-1 py-0.5 text-white max-w-[110px]"
                        >
                          {devices.map((device, i) => (
                            <option key={device.deviceId} value={device.deviceId}>
                              {device.label || `Cam ${i + 1}`}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                    <div className="relative aspect-video bg-slate-950 rounded-lg overflow-hidden border border-white/5">
                      <Webcam
                        key={deviceIdRostro}
                        ref={webcamRostroRef}
                        audio={false}
                        screenshotFormat="image/jpeg"
                        videoConstraints={{ deviceId: deviceIdRostro ? { exact: deviceIdRostro } : undefined }}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={capturarRostro}
                        className="flex-1 rounded-lg bg-sky-600 py-1.5 text-xs font-semibold hover:bg-sky-500 text-white"
                      >
                        {t.captureFace}
                      </button>
                      <button
                        type="button"
                        onClick={analizarCaptura}
                        disabled={analizando || !fotoRostro}
                        className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold hover:bg-indigo-500 text-white"
                      >
                        {analizando ? t.analyzing : t.analyzeBtn}
                      </button>
                    </div>
                  </div>

                  <div className="rounded-xl overflow-hidden border border-white/10 bg-black p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-teal-400">{t.idCam}</span>
                      {devices.length > 1 && (
                        <select
                          value={deviceIdCedula}
                          onChange={(e) => setDeviceIdCedula(e.target.value)}
                          className="text-[9px] bg-slate-900 border border-white/10 rounded px-1 py-0.5 text-white max-w-[110px]"
                        >
                          {devices.map((device, i) => (
                            <option key={device.deviceId} value={device.deviceId}>
                              {device.label || `Cam ${i + 1}`}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                    <div className="relative aspect-video bg-slate-950 rounded-lg overflow-hidden border border-white/5">
                      <Webcam
                        key={deviceIdCedula}
                        ref={webcamCedulaRef}
                        audio={false}
                        screenshotFormat="image/jpeg"
                        videoConstraints={{ deviceId: deviceIdCedula ? { exact: deviceIdCedula } : undefined }}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={capturarCedula}
                      className="w-full rounded-lg bg-teal-600 py-1.5 text-xs font-semibold hover:bg-teal-500 text-white"
                    >
                      {t.captureId}
                    </button>
                  </div>
                </div>

                {analisisSnapshot && (
                  <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-3 text-xs text-indigo-200">
                    <p className="font-bold mb-1">{t.riskAnalysisTitle}</p>
                    <p>Riesgo: {analisisSnapshot.analisis_riesgo.score_riesgo}/100 — {analisisSnapshot.analisis_riesgo.recomendacion}</p>
                    <p className="text-slate-400 mt-1">{analisisSnapshot.analisis_riesgo.observaciones}</p>
                  </div>
                )}

                {error && (
                  <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
                    {error}
                  </p>
                )}

                {buscandoCedula && (
                  <p className="text-xs text-sky-300 bg-sky-500/10 border border-sky-500/30 rounded-lg px-3 py-2">
                    {lang === "es" ? "Consultando Registro Civil / SRI..." : "Querying Civil Registry / SRI..."}
                  </p>
                )}

                {visitaRegistradaOriginal ? (
                  /* Validation Card instead of normal submit */
                  <div className="border border-white/10 rounded-2xl p-5 bg-slate-900 shadow-xl space-y-4">
                    <div className="flex items-center justify-between border-b border-white/5 pb-2">
                      <h3 className="text-xs font-bold text-amber-400 flex items-center gap-1.5 uppercase tracking-wider">
                        <span>🛡️</span> Validación de Pase de Invitado
                      </h3>
                      <button
                        type="button"
                        onClick={() => setVisitaRegistradaOriginal(null)}
                        className="text-[10px] text-slate-500 hover:text-slate-300"
                      >
                        Limpiar validación
                      </button>
                    </div>

                    <div className="space-y-2 text-xs">
                      {/* Placa match */}
                      <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-white/5">
                        <div className="text-left">
                          <span className="text-slate-400 block text-[9px] uppercase font-semibold">Placa Registrada:</span>
                          <strong>{visitaRegistradaOriginal.placa || "Peatonal / Sin placa"}</strong>
                        </div>
                        <div className="text-right">
                          <span className="text-slate-400 block text-[9px] uppercase font-semibold">Placa Observada:</span>
                          <strong>{form.placa || "—"}</strong>
                        </div>
                        <div>
                          {(!visitaRegistradaOriginal.placa && !form.placa) || (visitaRegistradaOriginal.placa?.toUpperCase() === form.placa?.toUpperCase()) ? (
                            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded text-[9px] font-bold">Coincide</span>
                          ) : (
                            <span className="bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2 py-0.5 rounded text-[9px] font-bold">Diferencia</span>
                          )}
                        </div>
                      </div>

                      {/* Color match */}
                      <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-white/5">
                        <div className="text-left">
                          <span className="text-slate-400 block text-[9px] uppercase font-semibold">Color Registrado:</span>
                          <strong>{visitaRegistradaOriginal.color_vehiculo || "S/R"}</strong>
                        </div>
                        <div className="text-right">
                          <span className="text-slate-400 block text-[9px] uppercase font-semibold">Color Observado:</span>
                          <strong>{colorVehiculo || "—"}</strong>
                        </div>
                        <div>
                          {(!visitaRegistradaOriginal.color_vehiculo && !colorVehiculo) || (visitaRegistradaOriginal.color_vehiculo?.toLowerCase() === colorVehiculo?.toLowerCase()) ? (
                            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded text-[9px] font-bold">Coincide</span>
                          ) : (
                            <span className="bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2 py-0.5 rounded text-[9px] font-bold">Diferencia</span>
                          )}
                        </div>
                      </div>

                      {/* Personas match */}
                      <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-white/5">
                        <div className="text-left">
                          <span className="text-slate-400 block text-[9px] uppercase font-semibold">Ocupantes Registrados:</span>
                          <strong>{visitaRegistradaOriginal.cantidad_personas || 1}</strong>
                        </div>
                        <div className="text-right">
                          <span className="text-slate-400 block text-[9px] uppercase font-semibold">Ocupantes Observados:</span>
                          <strong>{numPersonas}</strong>
                        </div>
                        <div>
                          {visitaRegistradaOriginal.cantidad_personas === numPersonas ? (
                            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded text-[9px] font-bold">Coincide</span>
                          ) : (
                            <span className="bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2 py-0.5 rounded text-[9px] font-bold">Diferencia</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Novedades box */}
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Registro de Novedades (Discrepancias)</label>
                      <textarea
                        value={novedadesText}
                        onChange={(e) => setNovedadesText(e.target.value)}
                        rows={2}
                        className="w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-xs outline-none focus:border-sky-500 text-white"
                        placeholder="Describe novedades observadas aquí..."
                      />
                    </div>

                    {/* Verification buttons */}
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={handleAprobarVerificacion}
                        disabled={loading}
                        className="flex-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white py-3 text-xs font-bold transition-all shadow-lg flex items-center justify-center gap-1.5"
                      >
                        Aprobar Ingreso ✓
                      </button>
                      <button
                        type="button"
                        onClick={handleSolicitarAutorizacion}
                        disabled={loading}
                        className="flex-1 rounded-xl bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30 py-3 text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                      >
                        Solicitar Autorización ⚠️
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="submit"
                    disabled={loading || !form.empresa_proveedor.trim()}
                    className="w-full rounded-xl bg-emerald-600 py-3.5 font-bold hover:bg-emerald-500 text-white shadow-lg text-xs tracking-wider uppercase cursor-pointer"
                  >
                    {loading ? t.submitting : t.submitBtn}
                  </button>
                )}
              </form>

              {resultado && <RiskCardPanel resultado={resultado} lang={lang} />}
            </div>

            {/* Hikvision preview column */}
            <div className="space-y-6">
              <div className="rounded-2xl border border-white/10 bg-slate-900 p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-white/5 pb-2">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-sky-400">📹 Cámaras de Red (Túnel Local)</h2>
                  <button
                    onClick={fetchHikvisionSnaps}
                    disabled={cargandoHik}
                    className="text-[10px] text-sky-400 border border-sky-400/20 bg-sky-400/5 px-2 py-1 rounded hover:bg-sky-400/10"
                  >
                    {cargandoHik ? "..." : "🔄"}
                  </button>
                </div>

                <div className="space-y-4">
                  {/* Camera LPR */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center text-[10px] text-slate-400">
                      <span>🚗 Garita Vehicular (LPR)</span>
                      <span className="text-[9px] font-mono bg-slate-950 px-1 py-0.5 rounded">192.168.1.10</span>
                    </div>
                    <div className="relative aspect-video rounded-xl overflow-hidden border border-white/10 bg-black flex items-center justify-center text-xs text-slate-500">
                      {hikSnaps && hikSnaps.lpr?.base64 ? (
                        <img src={`data:image/jpeg;base64,${hikSnaps.lpr.base64}`} className="w-full h-full object-cover" />
                      ) : (
                        <div className="text-center p-3">
                          <p>📷 No Signal</p>
                          <p className="text-[9px] text-slate-600 mt-1">Local stream offline</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Camera Door */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center text-[10px] text-slate-400">
                      <span>👤 Lobby Peatonal (Portero)</span>
                      <span className="text-[9px] font-mono bg-slate-950 px-1 py-0.5 rounded">192.168.1.11</span>
                    </div>
                    <div className="relative aspect-video rounded-xl overflow-hidden border border-white/10 bg-black flex items-center justify-center text-xs text-slate-500">
                      {hikSnaps && hikSnaps.puerta?.base64 ? (
                        <img src={`data:image/jpeg;base64,${hikSnaps.puerta.base64}`} className="w-full h-full object-cover" />
                      ) : (
                        <div className="text-center p-3">
                          <p>📷 No Signal</p>
                          <p className="text-[9px] text-slate-600 mt-1">Local stream offline</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : activeScreen === "activos" ? (
          /* Active Vehicles Tab */
          <div className="bg-slate-900 border border-white/10 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/5 pb-3">
              <div>
                <h2 className="text-lg font-bold text-white">{t.activeVehiclesTitle}</h2>
                <p className="text-xs text-slate-400 mt-0.5">Control de salidas de autos en la urbanización.</p>
              </div>

              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-xs outline-none focus:border-sky-500 text-white min-w-[200px]"
              />
            </div>

            {cargandoActivos ? (
              <p className="text-xs text-slate-400 animate-pulse text-center py-8">Cargando vehículos...</p>
            ) : filteredActiveVehicles.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-8 italic">{t.noActiveVehicles}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left text-slate-300">
                  <thead className="text-[10px] uppercase bg-white/5 text-slate-400">
                    <tr>
                      <th scope="col" className="px-4 py-2.5">Placa</th>
                      <th scope="col" className="px-4 py-2.5">Conductor</th>
                      <th scope="col" className="px-4 py-2.5">Cédula</th>
                      <th scope="col" className="px-4 py-2.5">Destino</th>
                      <th scope="col" className="px-4 py-2.5">Ingresó</th>
                      <th scope="col" className="px-4 py-2.5">Estado</th>
                      <th scope="col" className="px-4 py-2.5 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredActiveVehicles.map((v) => {
                      const dateStr = new Date(v.timestamp).toLocaleString("es-EC", {
                        day: "2-digit",
                        month: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit"
                      });
                      return (
                        <tr key={v.id} className="hover:bg-white/5 transition-colors">
                          <td className="px-4 py-3 font-extrabold text-sky-400 font-mono text-sm">{v.placa}</td>
                          <td className="px-4 py-3 font-semibold text-white">{v.visitor_name || "S/N"}</td>
                          <td className="px-4 py-3 font-mono text-slate-400">{v.cedula || "—"}</td>
                          <td className="px-4 py-3 font-medium text-slate-200">{v.torre ? `${v.torre} - ${v.departamento}` : v.departamento || "—"}</td>
                          <td className="px-4 py-3 text-slate-400">{dateStr}</td>
                          <td className="px-4 py-3">
                            <span className="bg-sky-500/10 text-sky-400 border border-sky-500/20 px-2 py-0.5 rounded text-[9px] font-bold">
                              {t.activeStatus}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              onClick={() => handleMarcarSalida(v.id)}
                              className="bg-rose-600/15 border border-rose-500/30 hover:bg-rose-600 hover:text-white px-2.5 py-1 rounded text-[10px] font-bold transition-all text-rose-400"
                            >
                              {t.markExitBtn}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          /* Expected vehicular arrivals */
          <div className="bg-slate-900 border border-white/10 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/5 pb-3">
              <div>
                <h2 className="text-lg font-bold text-white">{t.expectedVehiclesTitle}</h2>
                <p className="text-xs text-slate-400 mt-0.5">Control de ingresos agendados o pre-registrados en garitas peatonal/lobby.</p>
              </div>

              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-xs outline-none focus:border-sky-500 text-white min-w-[200px]"
              />
            </div>

            {cargandoEsperados ? (
              <p className="text-xs text-slate-400 animate-pulse text-center py-8">Cargando pre-registros...</p>
            ) : filteredExpectedArrivals.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-8 italic">{t.noExpectedVehicles}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left text-slate-300">
                  <thead className="text-[10px] uppercase bg-white/5 text-slate-400">
                    <tr>
                      <th scope="col" className="px-4 py-2.5">Conductor esperado</th>
                      <th scope="col" className="px-4 py-2.5">Cédula</th>
                      <th scope="col" className="px-4 py-2.5">Empresa</th>
                      <th scope="col" className="px-4 py-2.5">Destino</th>
                      <th scope="col" className="px-4 py-2.5">Registrado Por</th>
                      <th scope="col" className="px-4 py-2.5">Estado</th>
                      <th scope="col" className="px-4 py-2.5 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredExpectedArrivals.map((v) => {
                      return (
                        <tr key={v.id} className="hover:bg-white/5 transition-colors">
                          <td className="px-4 py-3 font-semibold text-white">{v.visitor_name || "S/N"}</td>
                          <td className="px-4 py-3 font-mono text-slate-400">{v.cedula || "—"}</td>
                          <td className="px-4 py-3">{v.empresa_proveedor}</td>
                          <td className="px-4 py-3 font-medium text-slate-200">{v.torre ? `${v.torre} - ${v.departamento}` : v.departamento || "—"}</td>
                          <td className="px-4 py-3 text-slate-400">{v.usuario_guardia || "Lobby Peatonal"}</td>
                          <td className="px-4 py-3">
                            <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded text-[9px] font-bold">
                              {t.expectedStatus}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              onClick={() => {
                                setForm({
                                  cedula: v.cedula || "",
                                  nombre_visitante: v.visitor_name || "",
                                  empresa_proveedor: v.empresa_proveedor || "",
                                  torre: v.torre || "",
                                  departamento: v.departamento || "",
                                  placa: v.placa || "",
                                  color_vehiculo: v.color_vehiculo || "",
                                  marca_vehiculo: v.marca_vehiculo || "",
                                  motivo_visita: v.motivo_visita || "",
                                });
                                setTipoVisitante(v.tipo_visitante || "Visitante");
                                setColorVehiculo(v.color_vehiculo || "");
                                setActiveScreen("registro");
                              }}
                              className="bg-sky-600/15 border border-sky-500/30 hover:bg-sky-600 hover:text-white px-2.5 py-1 rounded text-[10px] font-bold transition-all text-sky-400"
                            >
                              Seleccionar
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      {showScanner && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-white/10 rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-2xl relative text-white">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Escanear Pase QR</h3>
              <button
                type="button"
                onClick={() => setShowScanner(false)}
                className="text-slate-400 hover:text-white text-xs font-bold bg-white/5 border border-white/10 rounded-lg px-2.5 py-1"
              >
                ✕ Cerrar
              </button>
            </div>
            {buscandoVisita ? (
              <div className="text-center py-10 animate-pulse text-xs text-sky-400">
                Buscando detalles de la visita...
              </div>
            ) : (
              <div id="qr-reader" className="bg-slate-950 rounded-xl overflow-hidden border border-white/5"></div>
            )}
            <p className="text-[10px] text-slate-500 text-center leading-relaxed">
              Muestra el código QR recibido en el correo frente a la cámara o sube un screenshot de tu celular.
            </p>
          </div>
        </div>
      )}
      </main>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  onBlur,
  placeholder,
  required,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="block text-xs text-slate-400 mb-1 font-semibold">{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        placeholder={placeholder}
        required={required}
        className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs outline-none focus:border-sky-500 text-white"
      />
    </div>
  );
}

function RiskCardPanel({ resultado, lang }: { resultado: NuevaVisitaResponse; lang: "es" | "en" }) {
  const card = resultado.risk_card;
  const sri = resultado.detalle?.sri;
  const vehiculo = resultado.detalle?.vehiculo;

  let acompList = [];
  if (resultado.acompanantes) {
    try {
      acompList = JSON.parse(resultado.acompanantes);
    } catch {
      acompList = [];
    }
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-gradient-to-br from-slate-900 to-slate-800 p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-slate-400">Risk Card</p>
          <h2 className="text-xl font-bold">{resultado.empresa_proveedor}</h2>
        </div>
        <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${decisionBadgeClass(resultado.decision)}`}>
          {resultado.decision}
        </span>
      </div>

      <div className="flex items-end gap-2">
        <p className="text-4xl font-black text-white">{resultado.score}</p>
        <p className="text-xs text-slate-400 pb-1">/ 100 {lang === "es" ? "riesgo" : "risk"}</p>
        <span className="ml-auto rounded-lg bg-white/10 px-2 py-0.5 text-[10px] capitalize">
          {lang === "es" ? "nivel" : "level"} {card?.nivel ?? "—"}
        </span>
      </div>

      {sri && sri.visitor_name && (
        <div className="rounded-xl border border-white/5 bg-black/20 p-3.5 space-y-1 text-xs text-slate-300">
          <p className="font-semibold text-slate-200 border-b border-white/5 pb-1">{lang === "es" ? "Identidad Verificada" : "Verified Identity"}</p>
          <p className="text-slate-400 mt-1">{lang === "es" ? "Nombre" : "Name"}: <span className="text-white font-medium">{sri.visitor_name}</span></p>
          <p className="text-slate-400">{lang === "es" ? "Empresa Registrada" : "Registered Company"}: <span className="text-white font-medium">{sri.company}</span></p>
          <p className="text-slate-400">{lang === "es" ? "Contribuyente Fantasma" : "Ghost Company"}: <span className={sri.contribuyente_fantasma === "SI" ? "text-rose-400 font-bold" : "text-emerald-400 font-medium"}>{sri.contribuyente_fantasma || "NO"}</span></p>
        </div>
      )}

      {acompList.length > 0 && (
        <div className="rounded-xl border border-white/5 bg-black/20 p-3.5 space-y-1.5 text-xs text-slate-300">
          <p className="font-semibold text-slate-200 border-b border-white/5 pb-1">{lang === "es" ? "Acompañantes" : "Companions"}</p>
          <div className="space-y-1">
            {acompList.map((acomp: any, i: number) => (
              <p key={i} className="text-slate-200">
                👤 {acomp.nombre} <span className="text-slate-400 font-mono">({acomp.tipo_documento}: {acomp.cedula})</span>
              </p>
            ))}
          </div>
        </div>
      )}

      {vehiculo && vehiculo.placa && (
        <div className="rounded-xl border border-white/5 bg-black/20 p-3.5 space-y-1 text-xs text-slate-300">
          <p className="font-semibold text-slate-200 border-b border-white/5 pb-1">{lang === "es" ? "Detalles de Vehículo" : "Vehicle Details"}</p>
          <p className="text-slate-400 mt-1">{lang === "es" ? "Vehículo" : "Vehicle"}: <span className="text-white font-medium">{vehiculo.marca} {vehiculo.modelo}</span></p>
          <p className="text-slate-400">Color: <span className="text-white font-medium">{vehiculo.color}</span></p>
          <p className="text-slate-400">{lang === "es" ? "Propietario" : "Owner"}: <span className="text-white font-medium">{vehiculo.propietario}</span></p>
          <p className="text-slate-400">{lang === "es" ? "Multas ANT" : "ANT Fines"}: <span className={vehiculo.multas_pendientes > 0 ? "text-rose-400 font-bold" : "text-emerald-400 font-medium"}>${vehiculo.multas_pendientes || "0.00"}</span></p>
        </div>
      )}

      <p className="text-xs leading-relaxed text-slate-200 bg-black/30 rounded-xl p-3 border border-white/5">
        {resultado.reporte_guardia}
      </p>

      <p className="text-[10px] text-slate-500">
        ID: {card?.visita_id} · {resultado.tipo_garita}
      </p>
    </section>
  );
}
