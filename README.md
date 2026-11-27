# Código 402 · Agente que paga con x402

Agente autónomo con wallet dedicada, tope por pago, reintentos y verificación on-chain por RPC usando el estándar x402 en Stellar testnet.

**Track:** Agente que paga (x402) · Código 402 · BAF México × Programa de Embajadores de Stellar · Stellar testnet (dinero de prueba)

## Cómo correrlo

1. Instala las dependencias:
   ```bash
   npm install
   ```
2. Configura tu archivo `.env` a partir de `.env.example` con tus cuentas de Stellar testnet.
3. Inicia la API local con cobro x402:
   ```bash
   npm run api
   ```
4. En otra terminal, ejecuta el agente autónomo:
   ```bash
   npm run agente
   ```
5. Ejecuta la suite de pruebas automáticas:
   ```bash
   npm test
   ```
6. Consulta los detalles específicos de ejecución y verificación en [partes/Lian-monsalve/README.md](partes/Lian-monsalve/README.md).

## Hashes de prueba

### Mi primer pago en Stellar
- Hash: 426f1c56be92a92c7b66b749aa54f79708ae4ebb9894753cf77e493882490d23
- Verlo: https://stellar.expert/explorer/testnet/tx/426f1c56be92a92c7b66b749aa54f79708ae4ebb9894753cf77e493882490d23

### Mi API cobra con x402
- Pago de 0.01 USDC a mi API: 210ac562dbf81bb311719aaf4fa9e4cacf69a1271a58b0a056dc5ce9ad85d621
- Verlo: https://stellar.expert/explorer/testnet/tx/210ac562dbf81bb311719aaf4fa9e4cacf69a1271a58b0a056dc5ce9ad85d621

### Mi agente paga solo
- Tope por pago: $0.02. Lo que lo excede se rechaza sin transacción.
- Pago del agente a mi API: 24e7116452948fe16d109fb7dc4217f35629bba2363466a9636eba00d019bf42
- Verlo: https://stellar.expert/explorer/testnet/tx/24e7116452948fe16d109fb7dc4217f35629bba2363466a9636eba00d019bf42

### Mi verificador
- Pago que verifiqué con RPC: 5147142029673d5c6b569d0763b86bc2d54096cec4e1e0beedac40327a4fd879
- Verlo: https://stellar.expert/explorer/testnet/tx/5147142029673d5c6b569d0763b86bc2d54096cec4e1e0beedac40327a4fd879

### Pago vigente verificado en testnet (Sesión 5)
- Hash: 69bc71d372b1f7194d359596111b184145fb67948025c51e109106e647ccd862
- Verlo: https://stellar.expert/explorer/testnet/tx/69bc71d372b1f7194d359596111b184145fb67948025c51e109106e647ccd862

## Equipo y partes

- [Lian-monsalve](https://github.com/Lian-monsalve): [su parte](partes/Lian-monsalve/README.md)
