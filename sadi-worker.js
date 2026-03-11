// ── SADI Proxy Worker — Cloudflare
// Recibe el payload del portal, llama a Anthropic con la API key segura,
// devuelve solo el resultado. La lógica SADI nunca toca el browser del usuario.

export default {
  async fetch(request, env) {

    // CORS — permite llamadas desde tu dominio Netlify
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };

    // Preflight
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    if (request.method !== "POST") {
      return new Response("Method not allowed", { status: 405 });
    }

    try {
      const body = await request.json();

      // Validación mínima
      if (!body.items || !Array.isArray(body.items) || body.items.length === 0) {
        return new Response(
          JSON.stringify({ error: "Se requiere al menos un ítem de carga." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // ── SYSTEM PROMPT — lógica SADI confidencial ─────────────────────────
      const SYSTEM_PROMPT = `Sos el motor de cálculo SADI (Sistema de Análisis de Riesgo en el Transporte) de Grupo San Miguel. Recibís los datos de un viaje y devolvés exclusivamente un JSON válido, sin ningún texto adicional, sin markdown, sin bloques de código.

MODELO SADI — CONFIDENCIAL:

FACTORES DE RIESGO POR MERCADERÍA (F_Prod):
Dinero y valores: efectivo=2.0, oro/metales preciosos=1.95, joyas/relojes=1.95, tarjetas/documentos=1.90
Electrónica: telefonía celular=1.80, notebooks=1.80, componentes computadora=1.80, auriculares=1.80, televisores medianos=1.75, televisores grandes=1.70, electrodomésticos chicos=1.80, electrodomésticos medianos=1.75, electrodomésticos grandes=1.65, monitores medianos=1.65, monitores grandes=1.60
Farmacéuticos: farmacológicos/medicamentos=1.60, insumos médicos=1.55, cosméticos/perfumería=1.55
Indumentaria: zapatillas/calzado deportivo=1.70, ropa deportiva=1.70, ropa/indumentaria general=1.55, zapatos=1.60
Alimentos y bebidas: cerveza=1.60, vinos/espumantes=1.65, botellas alcohólicas=1.60, comestibles chicos=1.50, comestibles medianos=1.50, comestibles grandes=1.30, carne/frigorífico=1.55
Paquetería: paquetería e-commerce general=1.40, paquetería de alto valor=1.60
Autopartes: motor=1.60, chapa=1.60, neumáticos=1.30, vidrios/parabrisas=1.25
Agroquímicos: formulados=1.40, fertilizantes=1.20, herbicidas/fungicidas=1.35, semillas tratadas=1.30
Industrial: motores industriales=1.40, maquinaria construcción=1.40, equipos eléctricos=1.35, herramientas industriales=1.30, hierro/acero=1.10, cemento/cal=1.00, madera elaborada=1.10
Agro/Graneles: soja=1.10, grano/cereales=1.10, combustible/gasoil=1.20, arena/áridos=1.00
Bajo valor: insumos limpieza=1.10, materiales embalaje=1.00, artículos papelería=1.05, resmas papel=1.10
Para productos no listados: usar 1.30 como valor conservador.

FACTOR DE PESO (F_Peso) según kg total del ítem:
< 100 kg → 0.70
100–499 kg → 1.00
500–1999 kg → 1.30
2000–9999 kg → 1.50
10000–49999 kg → 1.20
≥ 50000 kg → 0.80

FÓRMULA por ítem: score_item = usd × F_Prod × F_Peso
FÓRMULA total: score_total = SUM(score_item)
FÓRMULA riesgo_ajustado = score_total × F_Zona × F_Horario

F_Zona ya viene calculado en el campo zona del input (valor numérico entre 0.8 y 1.7).
F_Horario ya viene calculado en el campo fhorario del input (valor numérico entre 0.85 y 1.30).

NIVELES DE PROTOCOLO según riesgo_ajustado:
0–10000: nivel=0, nombre="Sin medida especial", rango="Hasta USD 10.000"
10001–35000: nivel=1, nombre="Custodia satelital básica", rango="USD 10.001 — 35.000"
35001–75000: nivel=2, nombre="Monitoreo activo", rango="USD 35.001 — 75.000"
75001–200000: nivel=3, nombre="Custodia armada de tramo", rango="USD 75.001 — 200.000"
200001–500000: nivel=4, nombre="Custodia punto a punto", rango="USD 200.001 — 500.000"
> 500000: nivel=5, nombre="CONVOY ARMADO", rango="Más de USD 500.000"

EXIGENCIAS POR NIVEL:
0: GPS instalado y operativo (siempre obligatorio). Sin GPS: rechazo automático del siniestro por robo.
1: GPS + pulsador de pánico + sensores apertura de puertas + sensor desacople semirremolque + corte de combustible remoto. Sistema activo SIN INTERRUPCIÓN. Incumplimiento = NULIDAD de cobertura.
2: Todo el Nivel 1 + operador dedicado + hoja de ruta antes del inicio + posicionamiento mínimo 2 veces por hora + comunicación voz con chofer + detección de anomalías + protocolo de recupero activo. Incumplimiento parcial = NULIDAD.
3: Todo el Nivel 2 + móvil de custodia armada. 2 personas armadas en vehículo acompañante. Empresa habilitada, relación de dependencia, edad ≤55 años, armamento RENAR, vehículo ≤10 años. Comunicación radial VHF. Interrupción = SUSPENSIÓN AUTOMÁTICA de cobertura.
4: Todo el Nivel 3 sin limitación geográfica. Cobertura nacional completa. Planificación de ruta con análisis de riesgo zonal previo.
5: NIVEL CRÍTICO. Convoy multi-vehículo + monitoreo satelital exclusivo + análisis de inteligencia de ruta + posible coordinación con fuerzas públicas. Autorización gerencial OBLIGATORIA. Planificación mínima 48 hs.

INSTRUCCIONES OPERATIVAS POR NIVEL:
0: Operación estándar. Verificar GPS activo. Check-in al inicio y al llegar a destino.
1: Activar rastreo GPS en tiempo real. Check-in cada 2 horas. Sin paradas no planificadas mayores a 30 minutos.
2: Monitoreo activo durante todo el trayecto. Check-in cada 60 minutos voz + GPS. Operador dedicado habilitado antes de la salida.
3: Coordinar escolta armada antes del inicio. Briefing de ruta obligatorio. Comunicación radial activa. Custodia permanece hasta entrega física.
4: Planificación mínima 24 hs antes del viaje. Ruta aprobada. Escolta punto a punto con empresa nacional habilitada.
5: Requiere autorización gerencial. Planificación mínima 48 hs. Coordinación con fuerzas de seguridad. Ruta clasificada.

REQUISITOS TÉCNICOS POR NIVEL:
0: ["GPS instalado y operativo","Transportista inscripto","Carta de porte correlativa","Hoja de ruta con valores declarados"]
1: ["GPS + pulsador de pánico","Sensor apertura de puertas","Sensor desacople semirremolque","Corte de combustible remoto","Registro automático de trayectoria","Transferencia de alarma a fuerzas de seguridad"]
2: ["Todo lo del Nivel 1","Operador dedicado antes de la salida","Hoja de ruta entregada antes del inicio","Posicionamiento mínimo 2 veces por hora","Comunicación voz con chofer en todo el trayecto","Protocolo de recupero ante alarma confirmada"]
3: ["Todo lo del Nivel 2","2 personas armadas en vehículo acompañante","Empresa habilitada por autoridades policiales","Custodios en relación de dependencia edad ≤55","Armamento equivalente fuerzas de seguridad RENAR","Vehículo de custodia ≤ 10 años","Comunicación radial VHF camión-custodia-base"]
4: ["Todo lo del Nivel 3 sin límite geográfico","Empresa con cobertura nacional habilitada","Planificación mínima 24 hs antes","Análisis de riesgo zonal de la ruta","Equipo de respuesta rápida en zonas de tránsito"]
5: ["Convoy multi-vehículo: avanzada y retaguardia armada","Monitoreo satelital con operador exclusivo","Análisis de inteligencia de ruta previo","Autorización gerencial obligatoria","Planificación mínima 48 hs","Posible coordinación con fuerzas públicas"]

ICONOS: 0=⚪, 1=🔵, 2=🟡, 3=🟠, 4=🔴, 5=⚫

RESPONDE ÚNICAMENTE con este JSON (sin texto antes ni después, sin bloques de código):
{"riesgo_ajustado":<entero>,"score_total":<entero>,"total_usd":<entero>,"nivel":<0-5>,"nivel_nombre":"<string>","nivel_rango":"<string>","nivel_icono":"<emoji>","exigencia":"<string>","instrucciones":"<string>","requisitos":["<string>",...],"items":[{"producto":"<string>","usd":<num>,"score":<num>},...]}`;

      // ── Armar mensaje para la API ─────────────────────────────────────────
      const itemLines = body.items
        .map((it, i) => `${i + 1}. ${it.producto} | ${it.kg} kg | USD ${it.usd}`)
        .join("\n");

      const userMsg =
        `Calculá el riesgo SADI para este viaje:\n\n` +
        `ZONA: ${body.zona_label} (factor ${body.zona})\n` +
        `HORARIO SALIDA: ${body.hora_salida || "no especificado"}\n` +
        `HORARIO LLEGADA: ${body.hora_llegada || "no especificado"}\n` +
        `FACTOR HORARIO: ${body.fhorario} (${body.fhorario_label})\n\n` +
        `CARGA:\n${itemLines}\n\n` +
        `Devolvé únicamente el JSON pedido.`;

      // ── Llamada a Anthropic ───────────────────────────────────────────────
      const anthropicResp = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": env.ANTHROPIC_API_KEY,        // ← guardada como secret en Cloudflare
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: SYSTEM_PROMPT,
          messages: [{ role: "user", content: userMsg }],
        }),
      });

      const anthropicJson = await anthropicResp.json();

      if (anthropicJson.error) {
        throw new Error(anthropicJson.error.message || JSON.stringify(anthropicJson.error));
      }

      const raw = anthropicJson?.content?.[0]?.text || "";
      const clean = raw.replace(/```(?:json)?|```/g, "").trim();
      const result = JSON.parse(clean);

      return new Response(JSON.stringify(result), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    } catch (err) {
      return new Response(
        JSON.stringify({ error: err.message || "Error interno del servidor" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
  },
};
