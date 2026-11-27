import { fileURLToPath } from "node:url";
import { Horizon } from "@stellar/stellar-sdk";
import { wrapFetchWithPayment, x402Client, decodePaymentResponseHeader } from "@x402/fetch";
import { createEd25519Signer } from "@x402/stellar";
import { ExactStellarScheme } from "@x402/stellar/exact/client";
import { verificar } from "../../verificar.js";

const API_URL = process.env.API_URL || "http://localhost:3001/dato";
const NETWORK = "stellar:testnet";
const TOPE_POR_DEFECTO = process.env.TOPE || "$0.02";
const MIN_USDC = 0.02;
const MAX_REINTENTOS = 3;
const USDC_ISSUER = "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5";

const horizon = new Horizon.Server("https://horizon-testnet.stellar.org");

function parseMonto(valor) {
  if (typeof valor === "number") return valor;
  if (typeof valor === "string") {
    const limpio = valor.trim().replace(/^\$/, "");
    return limpio === "" ? NaN : Number(limpio);
  }
  return NaN;
}

/**
 * Valida la configuración de gasto y destino del agente x402.
 * @param {{ tope: number|string, monto: number|string, destino: string }} config
 * @returns {{ ok: boolean, motivos: string[] }}
 */
export function validarConfigAgente({ tope, monto, destino }) {
  const motivos = [];
  const topeNum = parseMonto(tope);
  const montoNum = parseMonto(monto);

  if (!Number.isFinite(topeNum) || topeNum <= 0) {
    motivos.push("el tope debe ser un número positivo");
  }
  if (!Number.isFinite(montoNum) || montoNum <= 0) {
    motivos.push("el monto debe ser un número positivo");
  }
  if (Number.isFinite(topeNum) && Number.isFinite(montoNum) && montoNum > topeNum) {
    motivos.push(`el monto (${montoNum}) excede el tope permitido (${topeNum})`);
  }
  if (typeof destino !== "string" || !/^G[A-Z2-7]{55}$/.test(destino)) {
    motivos.push("el destino debe ser una clave pública válida de Stellar (G... de 56 caracteres)");
  }

  return { ok: motivos.length === 0, motivos };
}

export async function saldoUSDC(publicKey) {
  const account = await horizon.loadAccount(publicKey);
  const usdc = account.balances.find(
    (b) => b.asset_code === "USDC" && b.asset_issuer === USDC_ISSUER,
  );
  return usdc ? parseFloat(usdc.balance) : 0;
}

function esperar(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function ejecutarPagoAgente({
  apiUrl = API_URL,
  tope = TOPE_POR_DEFECTO,
  minUsdc = MIN_USDC,
  maxReintentos = MAX_REINTENTOS,
} = {}) {
  if (!process.env.AGENTE_SECRETA) {
    throw new Error("Falta la variable de entorno AGENTE_SECRETA");
  }

  const signer = createEd25519Signer(process.env.AGENTE_SECRETA, NETWORK);
  console.log(`Agente: ${signer.address}`);
  console.log(`Tope por pago: ${tope}`);

  const saldo = await saldoUSDC(signer.address);
  console.log(`Saldo actual del agente: ${saldo} USDC`);

  if (saldo < minUsdc) {
    throw new Error(`Saldo insuficiente (${saldo} USDC < ${minUsdc} USDC). No se firma ninguna transacción.`);
  }

  const client = x402Client.fromConfig({
    schemes: [{ network: NETWORK, client: new ExactStellarScheme(signer) }],
    spendControls: { maxAmountPerPayment: tope },
  });
  const fetchConPago = wrapFetchWithPayment(fetch, client);

  for (let intento = 1; intento <= maxReintentos; intento++) {
    try {
      console.log(`Intento ${intento}/${maxReintentos}: consultando ${apiUrl}...`);
      const response = await fetchConPago(apiUrl);
      const data = await response.json();

      let settlement = null;
      const paymentHeader = response.headers.get("payment-response");
      if (paymentHeader) {
        settlement = decodePaymentResponseHeader(paymentHeader);
        console.log(`Hash de transacción: ${settlement.transaction}`);
        console.log(`Ver en Stellar Expert: https://stellar.expert/explorer/testnet/tx/${settlement.transaction}`);
      }

      return { status: response.status, data, settlement };
    } catch (error) {
      const msg = error?.message || String(error);
      if (msg.includes("spendControls")) {
        console.log(`Pago rechazado sin transacción: el cobro excede el tope de ${tope}`);
        return { rechazadoPorTope: true, motivo: msg };
      }
      console.warn(`Intento ${intento} falló: ${msg}`);
      if (intento < maxReintentos) {
        await esperar(1500);
      } else {
        throw new Error(`La API no respondió tras ${maxReintentos} intentos.`);
      }
    }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const hash = process.argv[2];

  if (hash) {
    if (!/^[0-9a-f]{64}$/i.test(hash)) {
      console.error("Uso: node --env-file=.env partes/Lian-monsalve/flujo-agente.js [hash_de_64_caracteres]");
      process.exit(1);
    }

    const destino = process.env.DESTINO || process.env.MI_PUBLICA;
    const monto = process.env.MONTO || "0.01";
    console.log(`🔎 Verificando pago on-chain: ${hash}`);
    console.log(`Esperado: ${monto} USDC hacia ${destino}`);

    const resultado = await verificar(hash, { destino, monto });
    if (resultado.ok) {
      console.log(`✅ ACEPTADO: ${resultado.monto} USDC de ${resultado.de} a ${resultado.a}`);
    } else {
      console.error(`❌ RECHAZADO: ${resultado.motivos.join("; ")}`);
      process.exit(1);
    }
  } else {
    let agentePublica = process.env.AGENTE_PUBLICA || "(no configurada)";
    if (!process.env.AGENTE_PUBLICA && process.env.AGENTE_SECRETA) {
      agentePublica = createEd25519Signer(process.env.AGENTE_SECRETA, NETWORK).address;
    }
    const destino = process.env.DESTINO || process.env.MI_PUBLICA || "(no configurada)";

    console.log("=== Resumen de configuración del agente x402 ===");
    console.log(`Tope activo por pago : ${TOPE_POR_DEFECTO}`);
    console.log(`Cuenta destino       : ${destino}`);
    console.log(`Cuenta del agente    : ${agentePublica}`);
  }
}
