# Hive Xant: Emergent Diffusion Pathways & Holy Mother Ant

An interactive bio-computational simulation of emergent stigmergic chemical diffusion pathways, asexual thelytokous parthenogenesis by the Holy Mother Ant, caste differentiation, fungal (*Cordyceps*-like) pathogenesis dynamics, Xant–Xroach cuticular symbiosis, and an acrylic Formicarium + Terrestrial Vestibule habitat.

---

## Mathematical Models & Governing Equations

All equations below reflect the exact discrete-time numerical formulations implemented in `src/sim/`.

### 1. Continuous & Discrete 2D Reaction–Diffusion (`DiffusionGrid`)

Three dynamic chemical channels—**Trail** ($T$), **Pathogen** ($P$), and **Alarm** ($A$)—evolve over a $220 \times 140$ spatial grid using a discrete approximation of the reaction–diffusion–evaporation PDE:

$$\frac{\partial C}{\partial t} = D \nabla^2 C - \gamma C + S(x, y)$$

where $C(x,y,t)$ is chemical concentration, $D$ is diffusivity, $\gamma$ is the evaporation/decay rate, and $S(x,y)$ represents organism secretions and user interventions.

#### 4-Neighbor Finite-Difference Update
On each simulation step with time scale $\Delta t$ (`speedMultiplier`), each open grid cell $(r, c)$ samples its 4-neighbor von Neumann mean:

$$\bar{C}_{r,c} = \frac{1}{4}\left(C_{r-1,c} + C_{r+1,c} + C_{r,c-1} + C_{r,c+1}\right)$$

Since $\bar{C}_{r,c} - C_{r,c} = \frac{1}{4}\nabla^2_{\text{5pt}} C_{r,c}$, the explicit ping-pong update combines Laplacian smoothing with multiplicative exponential decay:

$$C^{\text{next}}_{r,c} = \max\Big(0,\; \big[C_{r,c} + D \Delta t \, (\bar{C}_{r,c} - C_{r,c})\big] \cdot (1 - \gamma \Delta t)\Big)$$

#### Boundary, Wall & Deposition Equations
- **Domain Perimeter:** Zero-flux (Neumann-like) clamping at grid edges ($r \in [0, \text{rows}-1]$, $c \in [0, \text{cols}-1]$).
- **Solid Substrate / Walls (`walls[idx] = 1`):** Dirichlet zero boundary ($T^{\text{next}} = P^{\text{next}} = A^{\text{next}} = 0$), preventing chemical diffusion through subterranean bedrock and soil barriers.
- **Spore Radial Deposition (`addPathogen`):** Dispersed over radius $R_s$ with inverse-distance attenuation:

  $$\Delta P_{r+\Delta r,\, c+\Delta c} = \frac{\text{amount}}{1 + \sqrt{\Delta r^2 + \Delta c^2}}, \qquad P \le 5.0$$

- **Antiseptic Cleansing (`cleansePathogen`):** Linear radial falloff within cell radius $R_c = \lceil R_{\text{world}} / w_{\text{cell}} \rceil$:

  $$P_{r,c} \leftarrow \max\left(0,\; P_{r,c} - 2.0 \cdot \text{strength} \cdot \left(1 - \frac{d_{r,c}}{R_c}\right)\right), \qquad d_{r,c} \le R_c$$

#### Default Channel Parameters

| Channel | Symbol | Default $D$ | Default $\gamma$ | Concentration Cap | Biological Role |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Trail Pheromone** | $T$ | `0.18` | `0.015` | `3.0` | Stigmergic foraging highways |
| **Pathogen Spores** | $P$ | `0.12` | `0.020` | `5.0` | *Cordyceps* spore plumes |
| **Alarm Signal** | $A$ | `0.25` | `0.060` | `2.5` | Intruder alert & Soldier mobilization |

---

### 2. Static Radial Potential Fields

Two continuous guide fields are computed analytically on the grid:

- **Holy Mother Radiance ($M$):** Quadratic radial falloff around the Queen $(x_M, y_M)$ within radius $R_M = 450\text{ px}$ (expressed in cell units $R_{\text{cells}} = R_M / w_{\text{cell}}$):

  $$M_{r,c} = \begin{cases} \left(1 - \dfrac{d}{R_{\text{cells}}}\right)^2, & d < R_{\text{cells}} \\ 0, & d \ge R_{\text{cells}} \end{cases}, \qquad d = \sqrt{(c - c_M)^2 + \left((r - r_M)\frac{h_{\text{cell}}}{w_{\text{cell}}}\right)^2}$$

- **Food Scent Potential ($F$):** Linear radial falloff superposed by max-pooling across all active food sources $f$ within $R_{\text{cells}} = 28$:

  $$F_{r,c} = \max_{f} \left[\left(1 - \frac{d_f}{28}\right) \cdot \min\left(1,\; \frac{\text{amount}_f}{50}\right) \cdot \mathbf{1}_{d_f < 28}\right]$$

---

### 3. Dual-Antenna Chemotaxis & Steering (`Xant`)

Each Xant navigates locally without a global map by sampling chemical fields at three forward points—left ($-\phi$), center ($0$), and right ($+\phi$)—at lookahead distance $d_s$ and heading $\theta$:

$$\mathbf{p}_k = \begin{bmatrix} x + d_s \cos(\theta + \alpha_k) \\ y + d_s \sin(\theta + \alpha_k) \end{bmatrix}, \qquad \alpha_k \in \{-\phi, 0, +\phi\}$$

(For Workers, $d_s = 18\text{ px}$ and $\phi = 0.55\text{ rad} \approx 31.5^\circ$.)

#### Utility Scoring Functions
- **Foraging State (`hasFood = false`):**

  $$U(\mathbf{p}_k) = 4.0\, F(\mathbf{p}_k) + w_T\, T(\mathbf{p}_k) - 2.0\, \mathbf{1}_{\text{healthy}}\, P(\mathbf{p}_k)$$

  where $w_T = 1.5$ under `GATHER` or `SYMBIOSIS` edicts and $w_T = 1.0$ otherwise.

- **Homing State (`hasFood = true`):**

  $$U(\mathbf{p}_k) = 3.0\, M(\mathbf{p}_k) + 0.6\, T(\mathbf{p}_k) - 1.5\, \mathbf{1}_{\text{healthy}}\, P(\mathbf{p}_k)$$

- **Soldier Pursuit (`SOLDIER` or `CRUSADE`):**

  $$U_{\text{soldier}}(\mathbf{p}_k) = w_A\, A(\mathbf{p}_k) + 1.5\, P(\mathbf{p}_k)$$

  where $w_A = 0$ during the **Peace Accord** (`SYMBIOSIS` / `isPeaceActive`) so Soldiers ignore Xroaches and target only pathogen/zombie threats, and $w_A = 3.0$ otherwise.

#### Steering & Trail Reinforcement
The heading updates by turn rate $\omega$ toward the highest antenna score:

$$\theta_{t+1} = \begin{cases} \theta_t + \frac{1}{2}\eta, & U_C > \max(U_L, U_R) \\ \theta_t - \omega, & U_L > U_R \\ \theta_t + \omega, & U_R > U_L \\ \theta_t + \eta, & \text{otherwise} \end{cases}, \qquad \eta \sim \mathcal{U}\left(-\frac{\sigma}{2}, \frac{\sigma}{2}\right)$$

Movement integrates with speed $v_{\text{eff}} = v \cdot \Delta t$:

$$\mathbf{x}_{t+1} = \mathbf{x}_t + v_{\text{eff}} \begin{bmatrix} \cos\theta \\ \sin\theta \end{bmatrix}$$

Healthy Xants deposit trail pheromone at rate $\Delta T = 0.12\,\Delta t$ when carrying nectar and $\Delta T = 0.012\,\Delta t$ while exploring.

#### Devotional Spiral Orbit (`PRAISE`)
Under the `PRAISE` edict, Xants orbit the Holy Mother at target radius $R_{\text{orbit}} = 120\text{ px}$:

$$\theta = \text{atan2}(y_M - y,\; x_M - x) + \frac{\pi}{2} + 0.005\,(d - R_{\text{orbit}})$$

---

### 4. Parthenogenesis, Climate & Embryonic Incubation (`MotherQueen`, `Egg`, `FormicariumHabitat`)

- **Hydration & Relative Humidity:** Sponge moisture $W \in [30, 100]$ evaporates at $0.015\,\Delta t$ per step and maps linearly to nest relative humidity:

  $$\text{RH} = \text{round}\left(55 + 0.38\, W\right) \quad (\%)$$

- **Virgin Oogenesis (`MotherQueen`):** Maturation progress $E_Q \in [0, 1)$ advances inversely with `eggCycleDuration` ($\tau_E$, default $7\text{ s}$) plus nourishment bonuses $\Delta E_Q = 0.005 \cdot \text{ichor}$:

  $$\frac{dE_Q}{dt} = \frac{\Delta t}{\max(1.0, \tau_E)}$$

  Upon $E_Q \ge 1$, a diploid blastoderm egg is deposited with caste drawn from $(p_W, p_S, p_A, p_{Sc}) = (0.55, 0.20, 0.15, 0.10)$.

- **Humidity-Accelerated Egg Incubation (`Egg`):** Each egg incubates over $\tau_h \in [8, 13]\text{ s}$ modulated by nest humidity:

  $$\frac{dp_{\text{egg}}}{dt} = \frac{\Delta t \cdot \big(1 + 0.004(\text{RH} - 50)\big)}{\tau_h}$$

---

### 5. Fungal Pathogenesis & Contagion Kinetics (`Xant`)

Spore load $L \in [0, 100]$ evolves according to local pathogen concentration $P(x, y)$ when post-cleanse immunity $t_{\text{imm}} \le 0$:

$$\frac{dL}{dt} = \begin{cases} +0.4\, P(x,y)\,\Delta t, & t_{\text{imm}} \le 0 \text{ and } P(x,y) > 0.15 \\ -0.05\,\Delta t, & P(x,y) < 0.05 \text{ and } L < 85 \\ 0, & \text{otherwise} \end{cases}$$

Infection stages follow threshold boundaries on $L$:

$$\text{Stage}(L) = \begin{cases} \text{HEALTHY}, & L < 20 \\ \text{EXPOSED}, & 20 \le L < 50 \\ \text{PATHOGENIC}, & 50 \le L < 85 \quad (\text{sheds } 0.015\,\Delta t \text{ spores}) \\ \text{CORDYCEPS\_ZOMBIE}, & L \ge 85 \quad (\text{sheds } 0.045\,\Delta t \text{ spores}) \end{cases}$$

Zombie hosts undergo erratic oscillatory locomotion $v_Z = v_{\text{base}}\big(0.8 + 0.4\sin(2\psi_{\text{leg}})\big)$ while steering toward the Mother Queen to maximize spore dispersal.

---

### 6. Xant–Xroach Peace Accord & Symbiosis (`Xroach`, `Simulation`)

Each Xroach tracks a cuticular hydrocarbon mimicry bond $B \in [0, 100]$:

- **Under Peace (`isPeaceActive` or `isPacified`):**
  - Passive bond maturation and regeneration: $\frac{dB}{dt} = 4.0\,\Delta t$, $\frac{dH}{dt} = 1.5\,\Delta t$.
  - On proximity ($d < 22\text{ px}$) with a healthy Xant, trophallactic grooming boosts $B \leftarrow \min(100, B + 1.8\,\Delta t)$, heals the Xant ($+0.1\,\Delta t$), and feeds $+0.35$ Maternal Ichor every $4.5\text{ s}$.
  - Once $B \ge 50$, aerosol spore carriage ceases (`carriesSpore = false`) and the Xroach cleanses stray pathogen spores within $16\text{ px}$ at strength $0.25\,\Delta t$.
- **Under Conflict:** Roaches within $220\text{ px}$ of the Sanctum flee radially at $2.2\,v_{\text{base}}$, leak spores ($0.02\,\Delta t$), and take mandible damage ($0.9\,\Delta t$ from Soldiers, $0.25\,\Delta t$ from other castes).

---

## Features & Habitat Architecture

- **Formicarium & Terrestrial Vestibule Outworld:** Includes a sunlit surface foraging arena connected via vertical acrylic transfer tubes to subterranean chambers (*Sanctum*, *Incubation Nursery*, *Nectar Granary*, *Hydration Moisture Well*, and *Midden Quarantine Vault*).
- **Interactive Substrate Tools:** Inspect entities/chambers, drop nectar, excavate custom tunnels (`Dig Tunnel`), seal passages (`Soil Wall`), hydrate the moisture sponge, seed pathogen spores, spray antiseptic, force virgin eggs, or add Xroaches.
- **Diplomacy & Colony Management:** Toggle the **Xant–Xroach Peace Accord**, issue **Matriarch Edicts** (*Gather Nectar*, *Crusade*, *Quarantine*, *Devotional Orbit*, *Peace Accord*), trigger **Sacred Miracles**, or **Delete All Xants & Xroaches**.
- **Holy Mother Communicator:** Express server (`/api/mother/commune`) backed by `@google/genai` (with deterministic chemical fallback) translating natural-language queries into pheromone decrees and simulation actions.

---

## Getting Started

### Prerequisites
- Node.js (v20+ recommended)

### Installation & Running Locally

```bash
npm install
npm run dev
```

The app runs on `http://localhost:3000`.

### Environment Variables
Configure optional environment variables in `.env` (see `.env.example`):
- `GEMINI_API_KEY`: Enables Gemini-powered responses in the Subterranean Pheromone Communicator (if omitted, the server automatically uses its rule-based chemical translator fallback).

### Build & Typecheck

```bash
npm run lint   # TypeScript check (tsc --noEmit)
npm run build  # Production Vite build
```
