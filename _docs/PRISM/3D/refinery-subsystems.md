# PRISM Digital Twin — Worst-Case-Complexity Refinery Subsystem Catalog

Version: 1.0 · 2026-04-28

This catalog enumerates every subsystem that can plausibly appear at a fully
integrated coastal "worst-case" refinery (~300–400 kbpd, fuels + petrochem
backbone, marine + rail + truck dispatch). It is the source-of-truth list
the PRISM Digital Twin & Closed-Loop Execution feature uses to decide which
component classes deserve a 3D twin and which sensors / KPIs hang off them.

For each subsystem the catalog lists:
- **Equipment classes** worth twinning (one node per class, many instances).
- **Approximate instance counts** at a worst-case site.
- **Telemetry profile** — the canonical signals the twin expects from each
  class (PI tags, lab streams, valve positions, etc.).

Equipment-class IDs are the join key into the Cognite-style nodeset
(`src/app/reference/cdfMap/data.ts`). The 3D layout file
(`src/app/prism/pages/intelligence/DigitalTwin3D.data.ts`) tags every
synthesized component with both the subsystem id and the equipment-class id.

> **Telemetry shorthand.** T = temperature, P = pressure, F = flow,
> L = level, V = vibration, A = analyzer (composition / density),
> H = position / open%, E = electrical (kW, A, V), M = methane / VOC,
> S = strain / acoustic emission. Cadence: pri = 1 Hz, sec = 1 min,
> lab = batch / hourly.

---

## 1. CDU — Crude Distillation Unit
Atmospheric tower train, the largest single block at most refineries.

| Equipment class             | Count | Telemetry                                |
|-----------------------------|-------|------------------------------------------|
| Atmospheric tower (CDU-T1)  | 1     | T (per tray, 30+), P top/bottom, F draws |
| Pre-flash drum              | 1     | T, P, L, F vapor + liquid                |
| Atmospheric overhead drum   | 1     | T, P, L, F overhead, F reflux            |
| Side-strippers              | 4     | T, P, L per stripper                     |
| Crude charge pumps          | 4     | F, ΔP, V, bearing T, kW                  |
| Reflux pumps                | 2     | F, ΔP, V, bearing T                      |
| Side-draw pumps             | 8     | F, ΔP, V                                 |
| Pre-heat exchangers         | 24    | T in/out hot+cold, ΔP both sides         |
| Desalter                    | 2     | T, P, salt content lab, ΔP, mix-valve H  |
| Atmospheric fired heater    | 2     | Pass T (4×), firebox T, fuel F, O₂, COT  |
| Crude / overhead analyzer   | 4     | A (density, sulfur, salt, BS&W)          |
| Naphtha overhead condenser  | 1     | T, P, F, fan kW                          |
| Reflux drum                 | 1     | T, P, L                                  |

Subsystem total: ~55 modeled instances.

## 2. VDU — Vacuum Distillation Unit

| Equipment class              | Count | Telemetry                                 |
|------------------------------|-------|-------------------------------------------|
| Vacuum tower (VDU-T2)        | 1     | T (15+ trays/packing), P (deep vacuum), F |
| Vacuum fired heater          | 1     | Pass T (4×), firebox T, fuel F, O₂        |
| Ejector trains (3-stage)     | 2     | Steam F, T, P, condensate L               |
| Hot-well drum                | 1     | L, T, P                                   |
| LVGO/HVGO side-draws + pumps | 6     | T, F, V, ΔP                               |
| Slop wax pump                | 2     | F, ΔP, V                                  |
| Vacuum residue pump          | 2     | F, ΔP, V (high-T)                         |
| Wash-section quench pumps    | 2     | F, ΔP, V                                  |

Subsystem total: ~17 modeled instances.

## 3. Coker — Delayed Coker

| Equipment class              | Count | Telemetry                                 |
|------------------------------|-------|-------------------------------------------|
| Coke drum (twin pair)        | 4     | T (skin + skirt), P, switch valve H, fill |
| Coker fractionator           | 1     | Tray T, P, side-draw F                    |
| Coker fired heater           | 2     | Pass T, firebox T, COT, fuel F            |
| Decoking water pumps         | 2     | F, P (high), V                            |
| Quench / blowdown drum       | 2     | T, P, L                                   |
| Coker compressor (wet gas)   | 1     | Stage P, T, F, V (recip), rod drop        |
| LCGO / HCGO pumps            | 4     | F, ΔP, V                                  |
| Coke handling / bin          | 1     | Belt amps, bin level                      |

Subsystem total: ~17 modeled instances.

## 4. FCC — Fluidized Catalytic Cracker

| Equipment class              | Count | Telemetry                                 |
|------------------------------|-------|-------------------------------------------|
| Reactor riser + reactor      | 1     | T (riser top, dilute, dense), P, ΔP cyc   |
| Regenerator                  | 1     | Bed T, dilute T, P, ΔP, O₂, CO            |
| Catalyst slide valves        | 4     | H, ΔP, T                                  |
| Wet-gas compressor (WGC)     | 1     | Stage P, T, F, V (centrifugal, anti-surge)|
| Main fractionator            | 1     | Tray T, P, F draws                        |
| Slurry settler               | 1     | T, L, F                                   |
| Slurry / HCO pumps           | 4     | F, ΔP, V                                  |
| FCC air blower               | 1     | F, P, kW, V                               |
| CO boiler / stack            | 1     | T, P, fuel F, O₂, NOx, opacity            |
| Catalyst withdrawal hopper   | 2     | L, T                                      |

Subsystem total: ~17 modeled instances.

## 5. Hydrocracker (HCR)

| Equipment class                  | Count | Telemetry                              |
|----------------------------------|-------|----------------------------------------|
| HCR reactor (1st stage)          | 1     | Bed T (4 beds × 6 TIs), ΔP, P, H₂ F    |
| HCR reactor (2nd stage)          | 1     | Bed T, ΔP, P                           |
| HP separator                     | 1     | T, P (~150 bar), L                     |
| LP separator                     | 1     | T, P, L                                |
| Recycle gas compressor           | 1     | Stage P, T, F, V (centrifugal)        |
| Make-up H₂ compressor            | 1     | Stage P, T, F, V (recip)              |
| Charge / feed pump               | 2     | F, ΔP, V (high-P)                     |
| Fired heater                     | 1     | Pass T, firebox T, fuel F             |
| Product fractionator             | 1     | Tray T, P, F draws                    |
| Stripper                         | 1     | T, P, L                                |
| Amine absorber (HCR loop)        | 1     | T, P, lean/rich amine F                |

Subsystem total: ~12 modeled instances.

## 6. CCR — Catalytic Reformer

| Equipment class                  | Count | Telemetry                              |
|----------------------------------|-------|----------------------------------------|
| Reactor stack (4 beds)           | 4     | Bed T, ΔP, H₂/HC F                     |
| Recycle compressor               | 1     | Stage P, T, F, V                       |
| Catalyst regenerator             | 1     | T, P, ΔP, O₂, Cl₂ injection            |
| Reformer fired heater (4-pass)   | 1     | Pass T, firebox T, COT                 |
| Stabilizer                       | 1     | Tray T, P, F                           |
| Net-gas compressor               | 1     | Stage P, T, F, V                       |
| Charge / reflux pumps            | 4     | F, ΔP, V                               |

Subsystem total: ~13 modeled instances.

## 7. Naphtha Hydrotreater (NHT)

| Equipment class                  | Count | Telemetry                              |
|----------------------------------|-------|----------------------------------------|
| Reactor                          | 1     | Bed T (3×), ΔP, P                      |
| HP separator                     | 1     | T, P, L                                |
| LP separator                     | 1     | T, P, L                                |
| Recycle compressor               | 1     | Stage P, T, F, V                       |
| Charge pump                      | 2     | F, ΔP, V                               |
| Fired heater                     | 1     | Pass T, firebox T                      |
| Stripper                         | 1     | T, P, L                                |
| Air-cooler bank                  | 1     | T in/out, fan kW                       |

Subsystem total: ~9 modeled instances.

## 8. Distillate Hydrotreater (DHT / ULSD)

| Equipment class                  | Count | Telemetry                              |
|----------------------------------|-------|----------------------------------------|
| Reactor                          | 1     | Bed T (4×), ΔP, P                      |
| HP separator                     | 1     | T, P, L                                |
| LP separator                     | 1     | T, P, L                                |
| Make-up H₂ compressor            | 1     | Stage P, T, F, V                       |
| Recycle compressor               | 1     | Stage P, T, F, V                       |
| Charge pump                      | 2     | F, ΔP, V                               |
| Fired heater                     | 1     | Pass T, firebox T                      |
| Stripper                         | 1     | T, P, L                                |
| Sulfur analyzer                  | 1     | A (ppm S)                              |

Subsystem total: ~10 modeled instances.

## 9. FCC Gasoline Hydrotreater (Selectfining / S-Zorb-class)

| Equipment class                  | Count | Telemetry                              |
|----------------------------------|-------|----------------------------------------|
| Selectfining reactor             | 1     | Bed T, ΔP, P                           |
| HP separator                     | 1     | T, P, L                                |
| Recycle compressor               | 1     | Stage P, T, F, V                       |
| Charge pump                      | 2     | F, ΔP, V                               |
| Fired heater                     | 1     | Pass T, firebox T                      |
| Stabilizer                       | 1     | Tray T, P, F                           |

Subsystem total: ~7 modeled instances.

## 10. Alkylation (HF or Sulfuric)

| Equipment class                  | Count | Telemetry                              |
|----------------------------------|-------|----------------------------------------|
| Reactor / contactor              | 2     | T, P, mix-valve H, F                   |
| Acid settler                     | 2     | L, T, P                                |
| Iso-butane stripper              | 1     | Tray T, P, F                           |
| Depropanizer                     | 1     | Tray T, P, F                           |
| Refrigeration compressor         | 1     | Stage P, T, F, V (centrifugal)         |
| Acid regeneration column         | 1     | T, P, L                                |
| Caustic / treater drums          | 2     | L, T, ΔP                               |
| Charge / circulation pumps       | 4     | F, ΔP, V                               |

Subsystem total: ~14 modeled instances.

## 11. Isomerization (C5/C6)

| Equipment class                  | Count | Telemetry                              |
|----------------------------------|-------|----------------------------------------|
| Iso reactor                      | 2     | Bed T, ΔP, P                           |
| Stabilizer                       | 1     | Tray T, P                              |
| De-iso-hexanizer                 | 1     | Tray T, P                              |
| Make-up H₂ compressor            | 1     | Stage P, T, F, V                       |
| Charge pump                      | 2     | F, ΔP, V                               |
| Fired heater                     | 1     | Pass T, firebox T                      |

Subsystem total: ~8 modeled instances.

## 12. Sulfur Recovery Unit (SRU) — Claus + TGTU

| Equipment class                  | Count | Telemetry                              |
|----------------------------------|-------|----------------------------------------|
| Claus thermal reactor (furnace)  | 2     | T (1100 °C), P, F acid gas, F air     |
| Waste-heat boiler                | 2     | Steam F, T, P, BFW F                   |
| Catalytic converter beds         | 6     | Bed T (in/out), ΔP                     |
| Sulfur condensers                | 6     | T, ΔP, condensate L                    |
| Sulfur pit + degasser            | 1     | L, T, H₂S vapor analyzer               |
| TGTU reactor                     | 1     | Bed T, ΔP                              |
| Quench tower                     | 1     | T, L, F                                |
| Tail-gas analyzer                | 1     | A (SO₂, H₂S)                           |
| Sulfur loading pumps             | 2     | F, ΔP, T (jacketed)                    |

Subsystem total: ~22 modeled instances.

## 13. Amine Treating

| Equipment class                  | Count | Telemetry                              |
|----------------------------------|-------|----------------------------------------|
| Amine absorber columns           | 6     | T, P, lean/rich F, ΔP                  |
| Amine regenerator                | 2     | Tray T, P, reboiler F                  |
| Lean/rich exchanger              | 4     | T in/out, ΔP                           |
| Reflux drum                      | 2     | T, P, L                                |
| Lean amine pump                  | 4     | F, ΔP, V                               |
| Rich amine flash drum            | 2     | T, P, L                                |
| Filtration skid                  | 2     | ΔP, F                                  |
| Amine analyzer                   | 2     | A (loading, heat-stable salts)         |

Subsystem total: ~24 modeled instances.

## 14. Sour Water Stripper (SWS)

| Equipment class                  | Count | Telemetry                              |
|----------------------------------|-------|----------------------------------------|
| Stripper column                  | 2     | Tray T, P, ΔP, F overhead              |
| Reflux drum                      | 2     | T, P, L                                |
| Stripper feed/product exchanger  | 2     | T in/out, ΔP                           |
| Stripped water pump              | 2     | F, ΔP, V                               |
| Sour water flash drum            | 2     | T, P, L                                |
| H₂S / NH₃ analyzer               | 2     | A                                      |

Subsystem total: ~12 modeled instances.

## 15. Hydrogen Plant — Steam Methane Reformer (SMR + PSA)

| Equipment class                  | Count | Telemetry                              |
|----------------------------------|-------|----------------------------------------|
| Reformer furnace (top-fired)     | 1     | Tube skin T (32+), arch T, fuel F, O₂  |
| HT shift reactor                 | 1     | Bed T, ΔP, F                           |
| LT shift reactor                 | 1     | Bed T, ΔP, F                           |
| PSA train (4-bed)                | 1     | P (each bed), valve H, cycle timer     |
| Process gas boiler / WHB         | 1     | Steam F, T, P                          |
| Feed compressor                  | 1     | Stage P, T, F, V                       |
| Product H₂ compressor            | 1     | Stage P, T, F, V                       |
| BFW pump                         | 2     | F, ΔP, V                               |
| Methanator                       | 1     | Bed T, ΔP                              |

Subsystem total: ~10 modeled instances.

## 16. Cogen / Steam (Utilities)

| Equipment class                  | Count | Telemetry                              |
|----------------------------------|-------|----------------------------------------|
| HRSG                             | 2     | Steam F, T, P, BFW F, drum L           |
| Gas turbine generator            | 2     | E (kW, kVAR), F fuel, T exhaust, V     |
| Steam turbine generator          | 1     | E, P inlet/exhaust, V, bearing T       |
| Package boiler                   | 2     | Steam F, T, P, fuel F                  |
| Deaerator                        | 1     | L, T, P, vent F                        |
| BFW pumps                        | 4     | F, ΔP, V                               |
| Condensate pumps                 | 2     | F, ΔP, V                               |
| Letdown / desuperheater          | 2     | T, P, F                                |
| Steam header (HP/MP/LP)          | 3     | T, P, F                                |

Subsystem total: ~19 modeled instances.

## 17. Tank Farm

| Equipment class                  | Count | Telemetry                              |
|----------------------------------|-------|----------------------------------------|
| Crude tank (floating roof)       | 6     | L, T, density A, water cut, roof H     |
| Intermediate / feed tank         | 12    | L, T, A                                |
| Finished gasoline tank           | 6     | L, T, RVP A, octane A                  |
| Finished diesel tank             | 4     | L, T, sulfur A, cetane A               |
| Jet tank                         | 2     | L, T, freeze-point A                   |
| Resid / asphalt tank (heated)    | 3     | L, T, jacket steam F                   |
| LPG sphere                       | 4     | L, T, P                                |
| Tank dike sump                   | 6     | L, oil-on-water sensor                 |
| Transfer pumps                   | 12    | F, ΔP, V                               |

Subsystem total: ~55 modeled instances.

## 18. Marine Dock

| Equipment class                  | Count | Telemetry                              |
|----------------------------------|-------|----------------------------------------|
| Loading arms                     | 6     | F, T, swivel position                  |
| Vapor recovery skid              | 1     | F, P, VOC analyzer                     |
| Custody transfer meter           | 4     | F, T, P, density                       |
| Mooring sensors                  | 8     | Strain, position                       |
| Fire monitor                     | 4     | F, P                                   |
| Dock pump                        | 4     | F, ΔP, V                               |

Subsystem total: ~27 modeled instances.

## 19. Truck / Rail Racks

| Equipment class                  | Count | Telemetry                              |
|----------------------------------|-------|----------------------------------------|
| Truck loading bay                | 8     | F, T, custody meter                    |
| Rail loading spot                | 12    | F, T, custody meter, weigh             |
| Vapor recovery unit              | 1     | F, P, VOC                              |
| Additive injection skid          | 2     | F (ppm), tank L                        |
| Loading pumps                    | 6     | F, ΔP, V                               |

Subsystem total: ~29 modeled instances.

## 20. Flare System

| Equipment class                  | Count | Telemetry                              |
|----------------------------------|-------|----------------------------------------|
| Elevated flare stack             | 2     | Pilot T, F flare, F purge, smokeless steam F |
| Ground flare                     | 1     | Pilot T, F                             |
| KO drum                          | 2     | L, T, P, hydrocarbon analyzer          |
| Flare gas recovery compressor    | 1     | Stage P, T, F, V                       |
| Flare header                     | 1     | F, T, P, BTU analyzer                  |

Subsystem total: ~7 modeled instances.

## 21. Wastewater Treatment

| Equipment class                  | Count | Telemetry                              |
|----------------------------------|-------|----------------------------------------|
| API separator                    | 2     | L oil/water, T                         |
| DAF (dissolved air flotation)    | 1     | F, ΔP, T                               |
| Equalization basin               | 1     | L, T, pH                               |
| Aeration / activated sludge tank | 2     | DO, T, MLSS A                          |
| Clarifier                        | 2     | L, T, sludge blanket                   |
| Sludge pumps                     | 4     | F, ΔP, V                               |
| Effluent monitoring              | 1     | A (TOC, oil-in-water, pH, T)           |

Subsystem total: ~13 modeled instances.

## 22. Cooling Towers

| Equipment class                  | Count | Telemetry                              |
|----------------------------------|-------|----------------------------------------|
| Cooling tower cell               | 12    | T in/out, fan kW, drift, makeup F      |
| Cooling water pump               | 6     | F, ΔP, V                               |
| Side-stream filter               | 2     | ΔP, F                                  |
| Chemical injection skid          | 1     | F (ppm), tank L                        |
| Cooling water analyzer           | 1     | A (conductivity, free Cl, ORP, pH)     |

Subsystem total: ~22 modeled instances.

## 23. Substation / Electrical

| Equipment class                  | Count | Telemetry                              |
|----------------------------------|-------|----------------------------------------|
| Main transformer                 | 2     | E (MVA), oil T, winding T, dissolved gas A |
| MCC line-up                      | 6     | E per breaker, T                       |
| UPS                              | 2     | E, battery state-of-charge, T          |
| Emergency diesel generator       | 2     | E, fuel L, T, V                        |
| Switchyard breaker               | 4     | E, gas P (SF6), trip count             |

Subsystem total: ~16 modeled instances.

## 24. Air Compressor House (Plant + Instrument Air)

| Equipment class                  | Count | Telemetry                              |
|----------------------------------|-------|----------------------------------------|
| Plant air compressor             | 4     | Stage P, T, F, V                       |
| Instrument air dryer             | 2     | Dew point, ΔP, regen cycle             |
| Air receiver                     | 4     | P, L (condensate)                      |

Subsystem total: ~10 modeled instances.

## 25. Nitrogen Plant

| Equipment class                  | Count | Telemetry                              |
|----------------------------------|-------|----------------------------------------|
| N₂ generation skid (PSA / mem.)  | 2     | Purity A, F, P                         |
| N₂ storage (LIN dewar + vap)     | 1     | L, P, T                                |
| N₂ booster compressor            | 1     | Stage P, T, F, V                       |

Subsystem total: ~4 modeled instances.

## 26. Fire Water System

| Equipment class                  | Count | Telemetry                              |
|----------------------------------|-------|----------------------------------------|
| Fire water tank                  | 2     | L, T                                   |
| Diesel fire pump                 | 2     | F, ΔP, V, fuel L                       |
| Electric jockey pump             | 2     | F, ΔP, V, kW                           |
| Foam concentrate skid            | 2     | L, ΔP                                  |
| Deluge valve station             | 6     | H, P                                   |

Subsystem total: ~14 modeled instances.

## 27. Pipe Rack Network
The skeleton that ties everything together. Treated as a single twin layer.

| Equipment class                  | Count | Telemetry                              |
|----------------------------------|-------|----------------------------------------|
| Pipe-rack span (E/W spine)       | 6     | T per major line, F at meter stations  |
| Pipe-rack span (N/S cross-tie)   | 8     | T, F                                   |
| Steam tracer header              | 4     | T, F, condensate L                     |
| Cable tray / fiber spine         | 2     | (geometry only)                        |

Subsystem total: ~20 modeled instances.

## 28. Control Building

| Equipment class                  | Count | Telemetry                              |
|----------------------------------|-------|----------------------------------------|
| DCS server room                  | 1     | T, RH, smoke, UPS                      |
| Control room console             | 1     | (geometry; UI surfaces here)           |
| HVAC unit                        | 2     | T, RH, F                               |
| Cybersecurity rack (OT DMZ)      | 1     | (no telemetry — links to OT-cyber app) |

Subsystem total: ~5 modeled instances.

## 29. Lab

| Equipment class                  | Count | Telemetry                              |
|----------------------------------|-------|----------------------------------------|
| Lab building                     | 1     | (geometry)                             |
| GC / sulfur analyzer bench       | 1     | A (lab batch)                          |
| Octane engine                    | 1     | A (lab batch)                          |
| Sample conditioning skid         | 1     | T, P, F                                |

Subsystem total: ~4 modeled instances.

---

## Summary

- **29 subsystems** (plus the pipe-rack as a connecting layer).
- **~470 modeled instances** if everything is twinned at full
  worst-case depth. The 3D layout in `DigitalTwin3D.data.ts` renders a
  representative ~280 of these — enough to convey scale and exercise the
  layered toggles without bogging down the GPU.
- **~110 unique equipment classes** worth twinning. Each becomes one node
  in the Cognite-style data graph (`cdfMap/data.ts`) under a new
  `digital-twin` cluster, edge-linked back to the existing
  `industrial-core` resources (Assets, Time Series, Sequences, Events).
- Telemetry envelope per class is captured above; the 3D side panel
  surfaces the per-class envelope for whichever instance is selected.
