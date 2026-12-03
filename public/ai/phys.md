# The physics: units, motion, frames of reference, Newton's laws, waves and the constants

> Tab "Physics" of *Flat plane or Globe?*. Web page: /#tab-phys. Generated from the rendered page: same text, same computed numbers and sources; drawings are replaced by their captions and descriptions, formulas are TeX. Licence: content and data CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), Xyphophor (https://x.com/Xyphophor); source code MIT; third-party data keep the licence of their source, cited in each tab.

*Physics · the physics the other tabs use*

The other tabs use words like *inertial frame*, *angular velocity*, *GM* or *Coriolis* without stopping to define them. This tab gathers those definitions in one place, each with its formula and a figure, and says where on the site it is used. The mathematics they rest on, angles, vectors, derivatives, uncertainties and fitting, is in the [Math](/ai/math.md) tab. Nothing here is a measurement, and nothing here takes sides: Newton's laws and the units are the same tools for both models, and any model of the Earth has to obey them.

## Quantities, units and orders of magnitude

**A quantity is a number times a unit.** “6,371 km” says how many times the kilometre fits in the Earth's radius; the number alone means nothing. Since 20 May 2019 the seven base units of the International System (SI) are no longer defined by objects (the platinum kilogram in Sèvres) but by fixing the value of seven constants of nature[1]: the second by the frequency of the caesium atom, the metre by the speed of light, the kilogram by Planck's constant, and so on. Large and small numbers are written in scientific notation: 6.371 × 10⁶ m, 7.29 × 10⁻⁵ rad/s. The exponent counts the places the decimal point moves, so its *order of magnitude* is read at a glance.

**The seven SI base units and the constant that fixes each one since 2019[1]; and the prefixes the site uses.**

| Quantity | Unit | Fixed by |
| --- | --- | --- |
| time | second (s) | caesium-133 frequency Δν_Cs = 9 192 631 770 Hz |
| length | metre (m) | speed of light c = 299 792 458 m/s |
| mass | kilogram (kg) | Planck's constant h |
| electric current | ampere (A) | elementary charge e |
| temperature | kelvin (K) | Boltzmann's constant k_B |
| amount of substance | mole (mol) | Avogadro's number N_A |
| luminous intensity | candela (cd) | luminous efficacy K_cd = 683 lm/W |
| **Prefixes: n (nano) 10⁻⁹ · µ (micro) 10⁻⁶ · m (milli) 10⁻³ · k (kilo) 10³ · M (mega) 10⁶ · G (giga) 10⁹** | | |

## Position, velocity, acceleration

**Kinematics describes motion without asking what causes it.** A body's position x is measured from an origin chosen by the observer; its velocity v is how fast x changes, its acceleration a how fast v changes. All three are *vectors*: they have a size and a direction, and adding two of them means putting them end to end ([Math](/ai/math.md#math-h2vec), vectors). A speed of 900 km/h going east and the same speed going west are two different velocities.

$${\bar v = \frac{\Delta x}{\Delta t} = \frac{x_2 - x_1}{t_2 - t_1}},\qquad \bar a = \frac{\Delta v}{\Delta t}$$

Δ (delta) means “the change in”: Δx is the distance covered between two instants, Δt the time between them. Their ratio is the *mean* velocity over that interval: on a graph of x against t, the slope of the straight chord joining the two points.

$${\vec v = (v_x,\ v_y)},\qquad |\vec v| = \sqrt{v_x^2 + v_y^2},\qquad \vec v_{\text{total}} = \vec v_1 + \vec v_2$$

An arrow over a letter marks a vector. It splits into components along the axes, and its length, the *magnitude*, follows from Pythagoras. An airliner's ground speed is its airspeed plus the wind, added as arrows: that is the [Aviation](/ai/avia.md) tab's triangle of velocities.

## Frames of reference

**A frame of reference is an observer with axes and a clock.** Positions, velocities and accelerations only have a value relative to one. A frame is *inertial* when a body on which no force acts moves in a straight line at constant speed, or stays at rest: Newton's laws hold there as written. Galileo noticed in 1632 that, in the closed cabin of a ship sailing smoothly, flies, fish in a bowl and dripping water behave exactly as on land: no experiment inside can tell a uniform motion from rest[3]. Any frame moving at constant velocity relative to an inertial frame is itself inertial.

*Figure caption:* **Galileo Galilei** 1564–1642
[Justus Sustermans, c. 1640 (National Maritime Museum, London)](https://commons.wikimedia.org/wiki/File:Galileo.arp.300pix.jpg)

$${x\prime = x - V t},\qquad v\prime = v - V,\qquad a\prime = a$$

**Galilean change of frame.** A train moves at constant speed V along the platform. Positions and velocities measured on board (primed) differ from those measured on the platform, but accelerations are the same: V is constant, so it vanishes when differentiated. Forces, which give accelerations, are therefore the same in every inertial frame. That is why a smooth motion cannot be felt, and why “I would feel the Earth move” is not an argument: what is felt is acceleration, not speed.

**A rotating frame is not inertial.** On a merry-go-round, a ball rolled straight across seems to curve, and a passenger feels pushed outwards, although no one pushes. Written in the turning frame, Newton's second law only works if *inertial forces* are added: they are not caused by another body, they come from the frame's own acceleration[5]. The ground under our feet turns once a sidereal day, so it is a rotating frame; its rotation is slow enough that these forces are small, but instruments measure them.

$${\vec a\prime = \vec a - 2\,\vec\Omega\times\vec v\prime - \vec\Omega\times(\vec\Omega\times\vec r)}$$
$$a_\text{Coriolis} = 2\,\Omega\,v\,\sin\varphi,\qquad a_\text{centrifugal} = \Omega^2\,r$$

Ω is the frame's angular velocity, v′ and r the body's velocity and position in that frame, × the vector (cross) product, φ the latitude. The middle term is the Coriolis acceleration: it deviates anything that moves, to the right in the northern hemisphere; for an airliner at 250 m/s at 45° it is 0.0258 m/s², 0.26 % of gravity. The last term is the centrifugal acceleration, outward from the axis: 0.0339 m/s² at the equator. The figure shows the same ball seen from outside (straight line) and from the turning disc (curved).

**The inertial forces of a turning Earth, their size, and the tabs that measure them[5][8].**

| Force | Per unit mass | On the Earth | On this site |
| --- | --- | --- | --- |
| centrifugal | Ω² r cos φ, away from the axis | 0.0339 m/s² at the equator, 0 at the poles | [Gravity](/ai/grav.md) |
| Coriolis | 2 Ω × v, across the motion | ~10⁻⁴ m/s² per m/s of speed | [Foucault](/ai/fou.md), [Aviation](/ai/avia.md), [Rotation](/ai/rot.md) |
| Eötvös (vertical part of Coriolis) | 2 Ω v cos φ, up for eastward motion | a ship going east is lighter | [Aviation](/ai/avia.md), [Gravity](/ai/grav.md) |
| Euler | −(dΩ/dt) × r | negligible: Ω barely changes | — |

## Newton's three laws and universal gravitation

**The three laws (Principia, 1687)[4].** First: a body stays at rest or in uniform straight motion unless a force acts on it; this is what defines an inertial frame. Second: the force equals the mass times the acceleration. Third: when a body pushes another, the other pushes back with an equal and opposite force. **Mass is not weight.** Mass (kg) measures how hard a body is to accelerate and is the same everywhere; weight is the force of gravity on it, m g, in newtons (N = kg·m/s²), and changes with g. A bathroom scale measures a force and displays it divided by a standard g.

$${\sum \vec F = m\,\vec a = m\,\frac{d\vec v}{dt}}\qquad (\sum \vec F = 0\ \Leftrightarrow\ \vec v\ \text{constant})$$

Σ F is the sum of all forces on the body, added as arrows. If they cancel, the acceleration is zero and the first law follows: the first law is the second with no net force. On a book lying on a table, its weight and the table's push cancel.

$${\vec F_{A\to B} = -\vec F_{B\to A}}$$

The apple pulls the Earth up exactly as hard as the Earth pulls the apple down. The Earth's acceleration is far too small to see because its mass is 10²⁴ times larger. The two forces act on different bodies, so they never cancel each other.

$${F = \frac{G\,m_1\,m_2}{r^2}},\qquad g = \frac{G M}{R^2}$$

Every pair of masses attracts along the line joining them, with a force that falls as the square of the distance r between their centres; for a sphere, the attraction outside is as if all its mass were at the centre. G is the gravitational constant, first measured in the laboratory by Cavendish in 1798 with lead balls[7]. At the surface of a sphere of mass M and radius R, the acceleration is g = GM/R²: 9.820 m/s² for the Earth's GM and a radius of 6,371 km. The [Gravity](/ai/grav.md) tab compares measured g with this.

*Figure caption:* **Henry Cavendish** 1731–1810
[After the only likeness, sketched by William Alexander without his knowledge (G. Wilson, 1851)](https://commons.wikimedia.org/wiki/File:Cavendish_Henry_signature.jpg)

$${a_\text{Moon} = \frac{4\pi^2 r}{T^2} \approx g\,\left(\frac{R}{r}\right)^2}$$

**Newton's Moon test.** The Moon, at r = 60 Earth radii, goes round in T = 27.32 days: to bend its path into that circle it must fall towards the Earth by 2.723 mm/s². Gravity at the surface, weakened by (R/r)² = 1/3,600, gives 2.698 mm/s²[4][13]. The two agree to 1.0 %; counting the Moon's own mass (the Earth and the Moon both turn about their common centre, so G(M+m) in place of GM) gives 2.731 mm/s². The same force makes apples fall and keeps the Moon in orbit.

## Adding forces

**A force is an arrow: a size in newtons and a direction.** Several forces on one body act as a single force, their sum, found by putting the arrows end to end (the parallelogram rule, known to Stevin in 1586 and stated by Newton as the first corollary of his laws[15][4]). In practice, one adds them by components: choose two perpendicular axes, project every force on each, and add the numbers. Then the second law applies to the sum: a body whose forces add up to zero stays at rest or keeps its velocity, whatever the individual forces are. Drawing every force acting on a body, and only those, is called a free-body diagram; it is the first step of every mechanics problem.

*Figure caption:* **A force table, seen from above.** A ring is tied to three ropes that run over pulleys at the rim and carry 3, 4 and 5 kg: each rope pulls the ring towards its pulley with the weight it carries, m g. Starting from the centre, the ring slides along the sum of the three forces (black arrow) until that sum is zero; a little friction is added so that it stops. On the right the same three arrows end to end: the gap between start and finish is the sum, and at equilibrium the polygon closes. Click to pause.

$${\sum F_x = 0,\qquad \sum F_y = 0}\qquad F_x = F\cos\theta,\ \ F_y = F\sin\theta$$

**Equilibrium by components.** θ is the angle of each force from the x axis. A force of 10 N at 30° counts as 8.66 N along x and 5 N along y. A body is in equilibrium when both sums vanish, which is two equations for a flat problem and three in space. With 3, 4 and 5 kg the forces are 29.4, 39.2 and 49.1 N; three forces in the ratio 3 : 4 : 5 close a right triangle, so at equilibrium the two smaller ropes are at 90° to each other.

## Ropes and pulleys

**A rope only pulls, along itself, and with the same tension all along** when its mass and the pulleys' friction can be neglected. A pulley turns that pull in another direction without changing it. Two classic set-ups follow. In Atwood's machine (1784), two masses hang on either side of a pulley: the heavier goes down, the lighter up, both with the same acceleration, smaller than g[16]. In a block and tackle, the load hangs on several strands of the same rope: each strand carries the same tension, so n strands share the weight n ways, and the rope must be pulled n times as far as the load rises. The work done, force times distance, is the same either way: pulleys trade force for distance, they do not create energy.

*Figure caption:* **Two pulley systems, in real time.** Left, Atwood's machine with 3 kg against 2 kg, released from rest: on each block, its weight (amber) and the tension of the rope (blue), the same on both sides; their sum (black) is the block's mass times its acceleration, 1.96 m/s² for both. Right, a block and tackle with four strands lifts 40 kg (392 N) with a pull of 98 N; the hand draws four metres of rope for each metre the load rises. Rope and pulleys without mass or friction. Click to pause.

$${a = \frac{m_1 - m_2}{m_1 + m_2}\,g},\qquad T = \frac{2\,m_1 m_2}{m_1 + m_2}\,g$$

**Two free-body diagrams, two equations.** On the heavy block, m₁ a = m₁ g − T; on the light one, m₂ a = T − m₂ g. Adding them removes T and gives a; putting a back gives T. With 3 and 2 kg: a = g/5 = 1.96 m/s² and T = 23.5 N, between the two weights (19.6 and 29.4 N). Atwood built it to slow free fall down enough to time it by hand[16].

$${F = \frac{m\,g}{n}},\qquad d_{\text{rope}} = n\,h$$

**n strands, n times less force, n times more rope.** n is the number of strands that hold the moving block, h the height the load rises. With four strands, 40 kg are held by 98 N, a quarter of their 392 N; raising them by 1 m takes 4 m of rope. F × d_rope = m g × h: the work is the same.

## Inertia, kicks and collisions at an angle

**A moving body needs no force to keep moving.** A puck on ice keeps its speed and direction; only a force changes them (Newton's first law[4]). A short, hard blow is best described by its impulse J, the force multiplied by the time it lasts, in newton-seconds: it changes the velocity by J/m, as an arrow, in the direction of the blow. The new velocity is the old one plus that arrow, which is why a ball struck sideways does not go where it was struck but somewhere between. In a collision, the two bodies give each other equal and opposite impulses (the third law), so their total momentum, mass times velocity added as arrows, is the same before and after.

*[Figure: Animation: a billiard ball moving slightly diagonally hits another at rest; its velocity is split into components; the contact force changes only the component along the line of centres; momentum and energy are conserved; the same collision seen from two moving inertial frames shows the same acceleration]*

*Figure caption:* **A collision, then two changes of frame.** A 170 g ball moving at 2.00 m/s, slightly on a slant, keeps its velocity while nothing pushes it (first law); near the impact its velocity is split along the line of centres and across it; at the impact, the push between the balls acts along the line of their centres, equal and opposite on each (third law), and changes only the component along that line (second law: J = m v_n); momentum is unchanged and kinetic energy comes back after the squeeze; the push peaks near 1,403 N during the 0.3 ms of contact[24]; then the viewpoint glides, the grid showing it, to a frame that moves with the ball's horizontal speed, and later to one that moves with the ball itself (every image is seen from an inertial frame, so the paths stay straight); the three frames side by side show the same acceleration, 8,252 m/s² at the peak, the same curve three times; and a frame that kept following the ball through the impact would need a fictitious force. Slowed down; the contact, a fraction of a millisecond, is stretched; balls at true scale. Click to pause.

*Figure caption:* **Velocities add as arrows.** Left, a 170 g puck sliding at 2 m/s receives a blow of 0.255 N·s at 60° to its path: Δv = J/m = 1.5 m/s in that direction. It leaves at 3.04 m/s, 25.3° from its old path, the sum of the two arrows. Right, a ball A (170 g, 2.00 m/s, slightly on a slant) hits an identical ball B at rest. At the impact its velocity splits along the line joining the centres (violet, v_n = 1.58 m/s) and across it (grey, v_t = 1.23 m/s). The contact force (green) acts along that line only, equal and opposite on the two balls: it removes A's v_n and gives it to B, J = m v_n = 0.268 N·s, and leaves v_t alone, so the balls part at 90°. Billiard balls stay in contact for about 0.3 ms[24]: the push averages 893 N and peaks near 1,403 N, an acceleration of 841 g. Below, the total momentum, unchanged throughout, and the energy: the kinetic part dips during the contact while the balls are squeezed (light green), then comes back. Seen from above, no friction or spin; the contact, a fraction of a millisecond, is stretched. Click to pause.

$${\vec J = \vec F\,\Delta t = m\,\Delta\vec v}\quad\Rightarrow\quad \vec v^{\prime} = \vec v + \frac{\vec J}{m}$$

**The second law over a short time.** F is the force of the blow, Δt its duration, J their product. The kick of the animation, 0.255 N·s on 170 g, adds 1.5 m/s at 60° to 2 m/s: by components, (2 + 1.5 cos 60°, 1.5 sin 60°) = (2.75, 1.30) m/s, that is 3.04 m/s at 25.3°.

*Figure caption:* **One collision, three inertial frames.** The collision of the panel above, watched at once from the table, from a frame that moves with A's horizontal speed (1.95 m/s: there A only goes straight up before the impact), and from a frame that moves with A's whole velocity before the impact (there A is at rest and B comes at it). The table's dots slide by in the moving frames. Velocities, paths and the total momentum differ from one frame to the next; during the contact the acceleration of A (green) is the same arrow in all three, and the same number, up to 8,252 m/s² (841 g); so is its change of velocity. Each frame finds the total momentum and the energy conserved. (The total kinetic energy happens to be the same in these three frames: with two equal balls, one at rest, ½m|v − u|² + ½m|u|² = ½m|v|² for both of these u. In a frame moving another way it would differ.) None of the frames follows A once it is deflected: each keeps its speed, which is what keeps it inertial. Click to pause.

$${\vec v^{\prime} = \vec v - \vec u}\quad\Rightarrow\quad \Delta\vec v^{\prime} = \Delta\vec v,\qquad \vec F^{\prime} = m\,\frac{\Delta\vec v^{\prime}}{\Delta t} = \vec F$$

**Velocities depend on the frame, accelerations and forces do not.** u is the velocity of one inertial frame relative to the other: here A's horizontal speed, (1.95, 0) m/s, or its whole velocity before the impact, (1.95, 0.43) m/s. Every velocity measured in the moving frame is the one measured from the table minus u. Subtracting the same u before and after the impact leaves the change of velocity untouched, so all three observers measure the same acceleration and, with the same mass, the same force: the contact force is a property of the two balls, not of the observer. Momentum and kinetic energy are conserved in each frame; the momentum takes a different value in each. This is Galileo's relativity (Frames of reference, above): no experiment on the balls can tell which frame is “at rest”. A frame that kept following A through the impact would not be inertial: A would never move in it, and a fictitious force equal and opposite to the contact force would be needed to explain that.

*Figure caption:* **The same total push, three ways.** Three 170 g balls roll at 2 m/s into a headwind. The first is slowed by a steady wind of 0.068 N for 2.5 s; the second by two blows of 0.085 N·s; the third by a single blow of 0.17 N·s. Under each lane, the force against time: a long low strip or tall narrow spikes, but the same grey area, 0.17 N·s. On the right, the velocity and the running sum ∫F dt of the three: different paths, the same end, 1.0 m/s and −0.17 N·s. The balls do not end at the same place: the velocity changed at different moments. Slowed down; the blows are lengthened to be seen; the wind is taken as steady, while real drag grows with speed. Click to pause.

$${\vec J = \int \vec F\,dt = \sum_i \vec J_i}\quad\Rightarrow\quad \Delta\vec v = \frac{\vec J}{m}$$

**Only the area counts.** The integral ∫F dt is the area under the curve of the force against time, and the J_i are the impulses of separate blows. A small force for a long time, a big one for an instant, or several blows in a row change the velocity by the same amount if their areas add up to the same total: here 0.17 N·s on 0.17 kg, 1 m/s. The second law in this form, m Δv = ∫F dt, is how a contact force too short to measure is found from the velocities before and after. When the change happens matters for where the body goes, not for its final velocity.

$${m\vec v = m\vec v_1^{\prime} + m\vec v_2^{\prime}},\quad \tfrac12 m v^2 = \tfrac12 m v_1^{\prime 2} + \tfrac12 m v_2^{\prime 2}\ \Rightarrow\ \vec v_1^{\prime} \perp \vec v_2^{\prime}$$

**Why equal balls leave at right angles.** Momentum says the three velocity arrows close a triangle; energy (an elastic collision loses none) says v² = v₁′² + v₂′², Pythagoras: the triangle has a right angle between v₁′ and v₂′. Hit off-centre by one radius, the target leaves at 30° with 1.73 m/s and the striker at 1.00 m/s, from 2 m/s. Real billiard balls also spin and slide on the cloth, which bends these paths a little.

## Magnetic forces

**A magnetic field pushes on moving charges, sideways.** In 1820 Ørsted saw a compass needle turn when a current flowed in a wire beside it: currents make magnetic fields[17]. Lorentz wrote in 1895 the force on a charge q moving at v in a field B: q v × B, perpendicular to both[18]. Because it is always across the motion, it never changes the charge's speed, only its direction: in a uniform field the charge goes round a circle. Fields add as arrows too: a compass needle points along the sum of all the fields at its place, the Earth's and any other. The Earth's field and its direction everywhere are the subject of the Magnetism tab.

*Figure caption:* **Two magnetic forces.** Left, a positive charge in a field that points into the screen: the force (amber) stays at right angles to the velocity (blue) and points to the centre, so the charge circles at constant speed. A proton at 1 km/s in 50 µT, the order of the Earth's field, circles on 21 cm; an electron at the same speed on 0.11 mm. Right, a compass seen from above, with a vertical wire just north of it: when 5 A flow upward in the wire, at 5 cm it adds 20 µT pointing east to the 20 µT of the Earth's horizontal field, and the needle turns by 45° to point along the sum; the current cut, it comes back. Not to scale. Click to pause.

$${\vec F = q\,\vec v \times \vec B},\qquad r = \frac{m\,v}{|q|\,B}$$

**The cross product** v × B is an arrow perpendicular to both v and B, of size v B sin(angle between them); its direction follows the right hand (fingers from v to B, the thumb gives the force for a positive charge). For a velocity across the field the force is q v B, and setting it equal to m v²/r, the centripetal force, gives the radius. The masses and the charge of the proton and of the electron are those of CODATA[2].

$${B_{\text{wire}} = \frac{\mu_0\,I}{2\pi d}},\qquad \tan\delta = \frac{B_{\text{wire}}}{B_H}$$

**The field of a straight wire, and the compass.** I is the current, d the distance from the wire, μ₀ = 1.256 6 × 10⁻⁶ N/A² the magnetic constant[2]. 5 A at 5 cm give 20 µT. The needle settles along the sum of the wire's field and the horizontal part B_H of the Earth's, about 20 µT at mid-latitudes[19]; at right angles to each other, the angle δ from north has tan δ = 20/20, δ = 45°.

## Worked example: how far does a pushed ball go?

**The problem.** A steel ball 10 cm across is pushed from the ground by a force of 1,000 N pointing 30° above the horizontal, for 0.1 s. Where does it land? Every step uses only the rules above: find the mass, add the forces during the push, get the velocity it leaves with, then follow the flight under its weight alone, and then with the air as well. Steel weighs 7,850 kg per cubic metre[20]; the parabola of a thrown body goes back to Galileo[21].

**The ball, step by step. g = 9.81 m/s².**

| Step | Rule | Numbers | Result |
| --- | --- | --- | --- |
| 1. Mass | m = ρ · (4/3) π r³ | 7,850 × 4.19 × 0.05³ | m = 4.11 kg, weight W = m g = 40.3 N |
| 2. The push, by components | F_x = F cos 30°, F_y = F sin 30° | 1,000 × 0.866 ; 1,000 × 0.5 | F_x = 866 N, F_y = 500 N |
| 3. Sum of the forces during the push | ΣF = F + W (W points down) | (866, 500 − 40.3) N | a = ΣF/m = 239 m/s² at 28.0° |
| 4. Velocity at the end of the push | v = a Δt | 239 × 0.1 | v₀ = 23.85 m/s at 28.0°, from (1.05 m, 0.56 m) |
| 5. Flight in a vacuum | x = x₀ + v₀ cos α t, y = y₀ + v₀ sin α t − ½ g t² | y = 0 when t = 2.33 s | lands at 50.1 m; highest point 6.93 m |
| 6. With the air | drag ½ ρ C_D A v², against the velocity | ½ × 1.225 × 0.47 × 78.5 cm² × v² | 1.29 N at launch (3.2 % of the weight); lands at 49.2 m |
| Check: forgetting the weight during the push | v = F Δt / m, range v² sin 60° / g | 24.33 m/s at 30° | 52.3 m: 2 m too far |

*Figure caption:* **The ball, at true scale.** Horizontal and vertical distances are drawn at the same scale; only the ball is enlarged. First the push, slowed twenty times: the force F at 30° (blue) and the weight (amber) add to a push at 28.0° (black), which is why the ball leaves lower than 30°. Then the flight, slowed three times: in a vacuum (dashed) and in air (solid), with the weight, the velocity and the drag of the air (green), a tiny arrow at the same scale, 3.2 % of the weight at launch. The air costs 0.9 m: 49.2 m instead of 50.1 m. Click to pause.

$${x = v_0\cos\alpha\;t,\qquad y = v_0\sin\alpha\;t - \tfrac12 g t^2},\qquad R = \frac{v_0^2\sin 2\alpha}{g}$$

**Two independent motions.** With only the weight acting, nothing pushes sideways, so the horizontal velocity v₀ cos α never changes; vertically, the velocity falls by g every second, as for a dropped stone. The path is a parabola. From ground level the range is R = v₀² sin 2α / g, largest at 45°; our ball leaves from 0.56 m up at 28.0°, so the table solves y = 0 for t instead: 2.33 s, 50.1 m.

$${\vec F_D = -\tfrac12\,\rho\,C_D\,A\,|\vec v|\,\vec v},\qquad m\,\frac{d\vec v}{dt} = m\vec g + \vec F_D$$

**Air resistance.** ρ = 1.225 kg/m³ is the density of air at sea level[22], A = π r² the ball's cross-section, C_D ≈ 0.47 the drag coefficient of a smooth sphere at these speeds[23]. The drag points against the velocity and grows with its square. With it the equations have no simple solution: the computer adds the two forces at each millisecond and steps the velocity and the position forward (Runge–Kutta method). For a dense ball the drag is small; for a hollow 50 g ball of the same size it passes the weight above 15 m/s.

**What the example leaves out, said plainly:** the air during the 0.1 s of the push, the ball's spin (which, through the Magnus effect, lifts or drops a spinning ball), wind, and the slight change of C_D with speed. A thrown ball also starts from the hand, about 2 m above the ground, which adds several metres. Each of these is one more force to add to the sum, by the same rule.

## Why a windsock lifts

**A windsock is a tube of fabric that the wind has to hold up.** At rest it hangs limp from its frame; in a stiff breeze it stands out straight, and pilots read the wind's direction from where it points and its strength from how high it stands. The FAA's specification asks that it turn to face any wind of 3 knots or more and stand fully extended at 15 knots (28 km/h); a metal frame holds the mouth open and keeps the first 3/8 of its length rigid[25]. Three things happen as the wind rises. The sock swings round like a weathervane, because the frame pivots and the fabric trails downwind. The wind blows into the wide mouth and is slowed inside a tube that narrows: the air brought nearly to rest pushes outwards on the fabric with the dynamic pressure q = ½ρv², and the fabric becomes an inflated tube, stiff like a balloon. An inflated tube carries a bending moment of up to about π p r³ before it buckles[26]; here p ≈ q, which grows as the square of the wind. And as long as the tube droops, the wind meets it at an angle: the part of the wind that crosses the tube pushes it up and downwind, with a force that grows as the square of the wind and of the sine of the droop. The weight does not change. The sock rises until the three moments about the end of the frame balance.

*Figure caption:* **A windsock in a rising wind.** The wind rises from calm to 18 knots in 16 s, holds, and falls back. Left, a sock of the FAA's size 1 (2.5 m long, mouth 45 cm[25]) at true scale, its fabric wrinkled while the pressure inside is low; on the free part, its weight (amber, 1.1 N) and the wind's push across the tube (blue), at one scale; the green arc thickens with the moment the inflated tube carries. Right, the droop at equilibrium against the wind: 57° at 3 knots, where the FAA asks only that it turn into the wind; 25° at 7; 16° at 10; 5° at 15, the calibration point; straight from 16 knots. Dashed, the same without the tube's stiffness: the push alone leaves it 13° low at 15 knots. One number is tuned, the fabric's weight, to 80 g/m², so that the sock stands within 5° of horizontal at 15 knots. Click to pause.

$${m\,g\,a\cos\theta = \pi\,q\,r^3 + q\,C_n\,S\,a\sin^2\theta},\qquad q = \tfrac12\rho v^2$$

**Moments about the end of the frame.** θ is the droop below the horizontal, m the mass of the free fabric and a the distance of its centre of gravity, r the tube's radius at the end of the frame (18.3 cm), S the area of the free part seen from the side, C_n ≈ 1.2 the coefficient of a cylinder in a cross wind[23], ρ = 1.225 kg/m³ the density of the air[22] and v the wind. Left, the moment of the weight; right, the stiffness of the inflated tube and the moment of the wind's push across it. Both terms on the right grow as v²: from 3 to 15 knots, q goes from 1.5 to 36 Pa, 25 times more. At 15 knots the stiffness carries 0.70 N·m of the weight's 0.81 N·m, the push 0.11.

**What the model leaves out, said plainly.** The pressure inside is set to q; a real sock is open at the tail, the air flows through it, and the pressure inside is somewhat lower, which the calibration absorbs. The free part is treated as one stiff piece that bends only at the frame; a real sock also sags along its length, and its tail flutters. The tail's diameter, half the mouth's, is assumed: the FAA does not fix it. The fabric's weight is the one number tuned, on the FAA's 15 knots; the 80 g/m² it gives is that of a light coated fabric. What stays, whatever these details: the wind's effects grow as v² and the weight does not, so a sock rises steeply between calm and about 10 knots and then straightens slowly. ICAO's indicators carry five bands of two colours[27], often read as 3 knots each; that is a pilots' rule of thumb, not a standard.

## Circular motion and angular velocity

$${\omega = \frac{d\theta}{dt} = \frac{2\pi}{T}},\qquad v = \omega\,r$$

**Angular velocity.** ω (omega) is how fast an angle turns, in radians per second; T is the time for one turn. Every point of a turning body has the same ω, but its speed v grows with its distance r from the axis. For the Earth, ω = 7.292 × 10⁻⁵ rad/s[8]: one turn in 86,164 s. The [Rotation](/ai/rot.md) tab measures ω with ring lasers and gyroscopes, the [Scale](/ai/scale.md) tab shows it as a clock hand.

$${a_c = \frac{v^2}{r} = \omega^2 r},\ \text{towards the centre}$$

**Turning at constant speed is accelerating.** The speed keeps its size but not its direction: between two instants, the difference Δv of the velocity arrows points to the centre. Seen from the inertial frame that is a centripetal acceleration, provided by a force (the string of a sling, gravity for the Moon)[14]; seen from the turning frame it appears as the centrifugal force of the previous section, the same size and the opposite way. At the equator, ω²R = 0.0339 m/s², 0.35 % of g.

$${\frac{1}{T_\text{sid}} = \frac{1}{T_\text{sol}} + \frac{1}{T_\text{year}}}\ \Rightarrow\ T_\text{sid} \approx 86\,164\ \text{s}$$

**Two kinds of day.** The solar day (86,400 s, noon to noon) is a turn relative to the Sun; the sidereal day is a turn relative to the stars. Because the Earth also moves along its orbit, it has to turn a little more than once to face the Sun again: in a year it turns 366.24 times relative to the stars for 365.24 noons. With T_sol = 86,400 s and T_year = 365.2422 days, T_sid = 86,164.1 s. This is why the stars rise four minutes earlier every night ([Star trails](/ai/star.md)).

## Energy, momentum and angular momentum

**Three quantities that do not change.** In an isolated system, three totals stay constant whatever happens inside: the energy, the momentum (mass times velocity) and the angular momentum (the “amount of turning”). They follow from Newton's laws and save solving the motion step by step: knowing what is conserved often gives the answer directly.

$${E = \tfrac12\,m v^2 + m g h = \text{constant}},\qquad E_p = -\frac{G M m}{r}$$

The kinetic energy ½mv² is the energy of motion, the potential energy mgh that of height near the ground (in joules, J = kg·m²/s²). A ball dropped from h trades one for the other and reaches the ground at v = √(2gh), whatever its mass. Far from the ground, where g is no longer constant, the potential energy is −GMm/r: zero at infinity, negative when bound.

$${\vec p = m\,\vec v},\qquad \vec p_1 + \vec p_2 = \text{constant}\ \Rightarrow\ m_1 v_1 = -m_2 v_2$$

Two skaters at rest push each other apart: the total momentum was zero and stays zero, so the lighter one goes faster, the opposite way. A rocket works the same way with its exhaust gases, which is why it needs no air to push against.

$${L = m\,r^2\,\dot\theta = \text{constant}}\ \Leftrightarrow\ \frac{dA}{dt} = \frac{r^2\dot\theta}{2} = \text{constant}$$

**Kepler's second law** (1609): the line from the Sun to a planet sweeps equal areas in equal times[6]. It is the conservation of angular momentum L under a force aimed at the Sun: close in (small r), the planet turns faster (large θ̇). The Earth is fastest in early January, at perihelion, which is one reason the seasons do not have the same length ([Orbit](/ai/orb.md)).

$${T^2 = \frac{4\pi^2}{G(M+m)}\,a^3}$$

**Kepler's third law** (1619), as Newton derived it: the square of the period grows as the cube of the orbit's size a (half the long axis of the ellipse)[6][4]. With the Earth's GM, a GPS satellite at a = 26,560 km goes round in 11.97 h, half a sidereal day ([Satellites](/ai/sat.md)); the Moon, with GM alone, in 27.45 days, and with G(M+m) in 27.28 days, against 27.32 observed.

*Figure caption:* **Johannes Kepler** 1571–1630
[August Köhler, 1910, after an older portrait (Kepler Museum, Weil der Stadt)](https://commons.wikimedia.org/wiki/File:JKepler.jpg)

## Waves and light

**A wave carries energy without carrying matter.** The sea swell, sound, the seismic waves of the [Seismology](/ai/seis.md) tab, the pressure wave of Hunga Tonga ([Atmosphere](/ai/atmo.md)), radio and light are all waves: a disturbance that travels while each point only oscillates about its place. Light needs no medium and goes at c in vacuum, slower in air, water or glass.

$${v = \lambda\,f = \frac{\lambda}{T}},\qquad t = \frac{d}{v}$$

λ (lambda) is the wavelength, the distance between two crests; f the frequency, the number of crests passing per second (hertz, Hz), and T = 1/f the period. In one period the wave advances one wavelength. The travel time over a distance d is d/v: the seismology and Tonga tabs read distances from such times.

$${n_1 \sin\theta_1 = n_2 \sin\theta_2},\qquad n = \frac{c}{v}$$

**Refraction.** When light passes into a medium where it is slower (higher index n), it bends towards the perpendicular[11]. Air gets thinner with height, so its index slowly decreases upwards and a ray going nearly level bends gently downward, following the Earth's curve a little: that is atmospheric refraction, the subject of the [Refraction](/ai/ref.md) tab. The site always shows it beside the unrefracted value.

$${\frac{\Delta f}{f} \approx -\frac{v_r}{c}}\quad (v_r \ll c)$$

**The Doppler effect** (1842)[10]. A source moving away (v_r > 0) stretches its waves, so its frequency drops; one coming closer squeezes them, so it rises. That is the change in pitch of a passing siren. Only the speed along the line of sight, v_r, counts. Measured on starlight it gives the Earth's orbital speed ([Orbit](/ai/orb.md)); on satellite radio signals, their orbits ([Satellites](/ai/sat.md)).

## Constants: defined, measured, and local

**Not every “constant” is the same kind of number.** The seven constants of the SI are exact *by definition*: since 2019 the metre is the distance light travels in 1/299,792,458 s, so c cannot be measured any more, only used[1]. The gravitational constant G is a universal constant that is *measured*, and is the least well known of all (2 parts in 100,000)[2]. The Earth's GM, its rotation ω, its radius and the local g are *properties of one planet*, not universal constants: g changes from place to place, and the “standard” g_n = 9.80665 m/s² is a convention adopted in 1901 for weighing, not a value found anywhere in particular[12]. That last distinction is the site's purity rule: a measurement of the radius may never have used the radius ([Results](/ai/results.md)).

**The constants the site uses, and what kind each one is[1][2][8][9][12].**

| Symbol | Name | Value | Unit | Kind |
| --- | --- | --- | --- | --- |
| c | speed of light in vacuum[1] | 299 792 458 | m/s | exact, defines a unit |
| h | Planck constant[1] | 6.626 070 15 × 10⁻³⁴ | J·s | exact, defines a unit |
| e | elementary charge[1] | 1.602 176 634 × 10⁻¹⁹ | C | exact, defines a unit |
| k_B | Boltzmann constant[1] | 1.380 649 × 10⁻²³ | J/K | exact, defines a unit |
| N_A | Avogadro constant[1] | 6.022 140 76 × 10²³ | mol⁻¹ | exact, defines a unit |
| Δν_Cs | caesium-133 hyperfine frequency[1] | 9 192 631 770 | Hz | exact, defines a unit |
| K_cd | luminous efficacy of 540 THz light[1] | 683 | lm/W | exact, defines a unit |
| G | Newtonian constant of gravitation[2] | 6.674 30(15) × 10⁻¹¹ | m³ kg⁻¹ s⁻² | universal, measured |
| GM⊕ | Earth's gravitational parameter[8] | 3.986 004 418 × 10¹⁴ | m³/s² | property of the Earth |
| ω⊕ | Earth's mean angular velocity[8] | 7.292 115 × 10⁻⁵ | rad/s | property of the Earth |
| R_eq | Earth's equatorial radius (GRS80)[9] | 6 378 137 | m | property of the Earth |
| g_eq | normal gravity at the equator[9] | 9.780 33 | m/s² | property of the Earth |
| g_pole | normal gravity at the poles[9] | 9.832 19 | m/s² | property of the Earth |
| g_n | standard gravity[12] | 9.806 65 | m/s² | convention |

$${1\ \text{m} = c \times \frac{1}{299\,792\,458}\ \text{s}},\qquad 1\ \text{s} = \frac{9\,192\,631\,770}{\Delta\nu_\text{Cs}}$$

**A constant defines a unit.** The second is the duration of 9,192,631,770 oscillations of the radiation of the caesium-133 atom, the metre the distance light travels in 1/299,792,458 of that second. Any laboratory can rebuild them without a reference object. GPS clocks count these oscillations ([GPS](/ai/gps.md)).

$${g(\varphi) \approx \frac{G M}{R^2} - \omega^2 R \cos^2\varphi}\quad \text{(sphere, no flattening)}$$

**g is local.** On a turning sphere of radius 6,371 km, the centrifugal term lowers gravity from 9.820 m/s² at the poles to 9.786 m/s² at the equator. Measured, it goes from 9.832 to 9.780 m/s²[9]: the difference is larger because the Earth is also flattened, the equator being 21 km farther from the centre than the poles. Height, the rocks below and the tides change it further, in the fourth decimal and beyond ([Gravity](/ai/grav.md)).

## G, the constant that is hard to measure

**Why G is hard to pin down, and why that says nothing against gravity.** In Newton's law, F = G m₁m₂/r², the constant G says how hard two masses of one kilogram, one metre apart, pull each other: 6.674 × 10⁻¹¹ newton, the weight of about seven billionths of a gram[2]. Between ordinary objects that is tiny. In Cavendish's apparatus of 1798, two lead weights of 158 kg pull two balls of 0.73 kg with about 1.5 × 10⁻⁷ N each: the weight of 16 micrograms, one 47-millionth of the ball's own weight[7]. Nothing can shield it: the walls, the floor, the observer all pull as well. A 70 kg person standing 1 m from one ball pulls it with 3.4 × 10⁻⁹ N, 2.2 % of the weights' pull; Cavendish shut the room and read his scale through telescopes from outside[7]. The fibre that holds the arm creeps and loses energy in ways that shift the result[32], every dimension and every mass must be known to a few parts per million, and no theory predicts G or ties it to another constant: CODATA computes it in an adjustment of its own[31]. G is hard to measure because the force is weak and cannot be isolated, not because it is uncertain whether it exists: every one of these experiments sees the arm move.

*Figure caption:* **Cavendish's balance, seen from above at true scale.** A light arm of 1.86 m hangs from a wire inside a narrow case and carries a small lead ball at each end; two large weights on a frame that turns about the same axis are brought beside the balls, on opposite sides, so both pulls turn the arm the same way. The arm swings, slowly, around a new position, one swing every 7.0 minutes or so (the times are compressed 120 times); then the weights go to the other side, the long way round. The arm's turn, 3.00 divisions of the ivory scale at its end on average for the stiffer wire, is 3.6 mm: invisible at this scale, it is shown in the inset, magnified by the factor printed, and traced on the right as Cavendish read it. The middle of the swings gives the resting point without waiting for the arm to stop[7]. Click to pause.

$${G = \frac{\pi^2\,x\,r^2}{M\,N^2}}\qquad (F = m\,\frac{\pi^2}{N^2}\,x = \frac{G\,M\,m}{r^2})$$

**Timing the swing replaces knowing the wire.** A ball of mass m held by a twisted wire is pulled back towards its rest point with a force proportional to its displacement; one swing lasting N seconds means that force is m π² x/N² at a displacement x. The weight of mass M at a distance r pulls it aside with G M m/r². At the new resting point the two are equal, and m cancels. Cavendish's numbers: M = 158 kg, r = 22.5 cm, x = 3.6 mm and N ≈ 7.0 min give G ≈ 6.7 × 10⁻¹¹. He also allowed for the arm's own inertia (3.5 %), for the weights not facing the balls exactly (2.2 %) and for their pull on the arm, the far ball and the copper rods (2 %)[7]; our computation keeps his allowances. No property of the Earth enters: not its size, not g.

**Cavendish's own table, recomputed.** He printed every determination: 29 lines, each with the arm's motion when the weights were moved and the time of one swing, and the density of the Earth he drew from them (he never wrote G; the symbol came later)[7]. We typed the 29 lines. His formula, D = N²/(10 844 B), gives back every printed density to 0.006 or better, which checks both the transcription and our reading of his table's braces. The mean of the 29 densities is 5.448, not the 5.48 he wrote. He gives 5.48 for each of his two wires: the stiffer wire's 23 lines do average 5.48, but the first wire's six average 5.31, or 5.48 if their 4.88 is read as 5.88, which is probably what happened. Then the same lines turned into G with the formula above, with no Earth at all: 6.75 ± 0.05 × 10⁻¹¹ (mean and its standard error, 29 lines), 1.1 % above today's value. The 23 lines of his stiffer wire alone give 6.70 ± 0.05, 0.4 % off. The scatter from line to line, 0.28 (one standard deviation), is about 4 %: Cavendish himself blamed currents of air in the case[7].

*Figure caption:* **The 29 lines of 1798, each turned into G from the apparatus alone.** Amber: the six lines of the first wire (a swing of about 15 minutes); blue: the 23 lines of the stiffer wire (about 7 minutes). Dashed, their mean; solid, today's value[7][2]. The first wire's lines scatter more and lie higher; the stiffer wire's lie within a few percent of today's value. Data: our transcription of p. 520, recomputed by `fog build phys-g`.

**Since Cavendish.** The experiment has been repeated with torsion balances (Reich, Baily, Cornu and Baille, Boys with a fibre of quartz, Braun in a partial vacuum), with ordinary beam balances and a lead sphere or a 100-tonne block of lead under one pan (Jolly, Poynting, Richarz and Krigar-Menzel)[28], by timing a balance's swing with and without nearby masses (Heyl, 1930 and 1942)[29][30], and since 1982 with torsion balances kept in vacuum and at constant temperature, with masses moved by machines, with a balance that weighs the change when tonnes of mercury move, and with clouds of cold atoms in free fall. The table gives each result with its source. Nineteenth-century authors gave the Earth's density, like Cavendish; we turn it into G with the Earth's GM, measured from satellites[8], and the volume of the GRS80 ellipsoid[9] (marked *): there the Earth's size enters, which it does not in any value published as G. The sixteen results that CODATA uses today, from 1982 to 2018, lie between 6.67191 and 6.67559 × 10⁻¹¹[31].

**Laboratory measurements of G, from Cavendish's table recomputed to CODATA's sixteen input data, with their sources[7][28][29][30][31]. G in 10⁻¹¹ m³ kg⁻¹ s⁻²; * a density turned into G with the Earth's GM and volume.**

| Year | Authors | Method | As published | G |
| --- | --- | --- | --- | --- |
| 1798 | H. Cavendish | torsion balance, 29 lines recomputed here (his density, then G from the apparatus alone) | density 5.448 | 6.75 ± 0.05 |
| 1838 | F. Reich | torsion balance (Cavendish's method) | density 5.44 ± 0.0233 | 6.764 * |
| 1843 | F. Baily | torsion balance (Cavendish's method) | density 5.6747 ± 0.0038 | 6.485 * |
| 1852 | F. Reich | torsion balance | density 5.5832 ± 0.0149 | 6.591 * |
| 1873 | A. Cornu and J. B. Baille | torsion balance (mercury masses) | density 5.56 | 6.618 * |
| 1881 | P. von Jolly | common balance (lead sphere under one pan) | density 5.692 ± 0.068 | 6.465 * |
| 1889 | J. Wilsing | vertical pendulum balance | density 5.579 ± 0.012 | 6.596 * |
| 1891 | J. H. Poynting | common balance | 6.6984 | 6.698 |
| 1895 | C. V. Boys | quartz-fibre torsion balance | 6.6576 | 6.658 |
| 1896 | R. von Eötvös | torsion balance (oscillation method) | 6.65 | 6.650 |
| 1896 | C. Braun | torsion balance in a partial vacuum | 6.65816 ± 0.00168 | 6.658 |
| 1898 | F. Richarz and O. Krigar-Menzel | common balance and a 100-tonne lead block | 6.685 ± 0.011 | 6.685 |
| 1930 | P. R. Heyl | torsion balance (period method) | 6.67 ± 0.005 | 6.670 |
| 1942 | P. R. Heyl and P. Chrzanowski | torsion balance (period method) | 6.673 ± 0.003 | 6.673 |
| 1982 | Luther and Towler (NIST-82) | fiber torsion balance, dynamic mode | 6.67248 ± 0.00043 | 6.67248 |
| 1996 | Karagioz and Izmailov (TR&D-96) | fiber torsion balance, dynamic mode | 6.6729 ± 0.0005 | 6.67290 |
| 1997 | Bagley and Luther (LANL-97) | fiber torsion balance, dynamic mode | 6.67398 ± 0.0007 | 6.67398 |
| 2000 | Gundlach and Merkowitz (UWash-00) | fiber torsion balance, dynamic compensation | 6.674255 ± 0.000092 | 6.67425 |
| 2001 | Quinn et al. (BIPM-01) | strip torsion balance, compensation mode, static deflection | 6.67559 ± 0.00027 | 6.67559 |
| 2002 | Kleinevoß et al. (UWup-02) | suspended body, displacement | 6.67422 ± 0.00098 | 6.67422 |
| 2003 | Armstrong and Fitzgerald (MSL-03) | strip torsion balance, compensation mode | 6.67387 ± 0.00027 | 6.67387 |
| 2005 | Hu et al. (HUST-05) | fiber torsion balance, dynamic mode | 6.67222 ± 0.00087 | 6.67222 |
| 2006 | Schlamminger et al. (UZur-06) | stationary body, weight change | 6.67425 ± 0.00012 | 6.67425 |
| 2009 | Luo et al.; Tu et al. (HUST-09) | fiber torsion balance, dynamic mode | 6.67349 ± 0.00018 | 6.67349 |
| 2014 | Quinn et al. (BIPM-14) | strip torsion balance, compensation mode, static deflection | 6.67554 ± 0.00016 | 6.67554 |
| 2014 | Prevedelli et al.; Rosi et al. (LENS-14) | double atom interferometer, gravity gradiometer | 6.67191 ± 0.00099 | 6.67191 |
| 2014 | Newman et al. (UCI-14) | cryogenic torsion balance, dynamic mode | 6.67435 ± 0.00013 | 6.67435 |
| 2018 | Li et al. (HUST-T-18) | fiber torsion balance, dynamic mode (time of swing) | 6.674184 ± 0.000078 | 6.67418 |
| 2018 | Li et al. (HUST-A-18) | fiber torsion balance, dynamic compensation (angular acceleration) | 6.674484 ± 0.000077 | 6.67448 |
| 2018 | Parks and Faller (JILA-18) | suspended body, displacement | 6.6726 ± 0.00025 | 6.67260 |

*Figure caption:* **All the measurements, close up and from afar.** One line per measurement, from Cavendish's (grey ticks: his 29 lines one by one, the dot their mean) to CODATA's sixteen (blue) with their error bars; the blue band is CODATA's recommended value and its uncertainty[31][28][29][30][7]. The window first spans 0.055 % of G or so: there the modern results disagree with each other by more than their error bars allow, which is what physicists call the problem of G. Then it widens to a few percent, where the nineteenth century and Cavendish come in, and finally to the whole range from 0 to twice G. Click to pause.

$${G\,M = \frac{4\pi^2 a^3}{T^2}},\qquad M = \frac{(G\,M)}{G}$$

**What the sky measures is G times a mass.** a is the radius of an orbit and T the time of one turn: Kepler's third law in Newton's form[6][4] gives the product G M of the central body from a length and a time, with no need to know G. Planets and spacecraft give the Sun's to about 75 parts in a trillion[33], satellites give the Earth's to 2 parts in a billion[8]. Only to split the product, to say how many kilograms the Earth has (5.972 × 10²⁴ kg), is G needed, and that is where its 22 parts per million come in. G's difficulty lives in the laboratory, not in the motions of the planets.

**Putting the disagreement in perspective.** The sixteen modern results are spread over 551 parts per million, 0.055 % of G, several times more than their stated uncertainties: some experiments carry errors nobody has found yet, and CODATA enlarges every uncertainty 3.9 times to make them agree[31]. That is a real, open problem of measurement. It is like knowing that you weigh 75 kg give or take 41 g: not knowing whether you weigh 75.00 or 75.04 kg does not make you weightless. Every result since 1798, by many different methods, lies between 6.465 and 6.764 × 10⁻¹¹; none is near 0, which is what an absence of attraction would give, and the weights would not move the arm. The same law with the same G is what the next section uses to find a planet.

**What would vindicate a world without gravitational attraction:** lead weights that do not move a torsion balance, or measurements of G that do not converge, wandering by tens of percent from one apparatus to the next. Neither has been seen: the arm moves every time, and the results have closed in from a few percent in Cavendish's day to a few hundredths of a percent.

## Neptune, found with the law of gravitation

**A planet that would not follow its tables.** William Herschel found Uranus in 1781; it then turned out to have been seen and catalogued as a star since 1690, by Flamsteed, Bradley, Mayer and Le Monnier. In 1821 Alexis Bouvard computed its tables with Newton's law, including the pulls of Jupiter and Saturn, and found that no single orbit fitted both the old sightings and the new observations; he kept the new ones and left the old aside. Within a few years Uranus was drifting from those tables too, by about 2′ in the 1840s[37]. Two men turned the question around: if an unknown planet beyond Uranus pulled it, where would it have to be, and how heavy, for Uranus to wander exactly this way? John Couch Adams in Cambridge and Urbain Le Verrier in Paris worked it out independently; Le Verrier published his result on 31 August 1846: a planet of 1/9 300 of the Sun's mass, at a heliocentric longitude of 326°32′ on 1 January 1847[34][35]. On the evening his letter reached Berlin, 23 September 1846, Johann Galle compared the sky with a new star map and found an 8th-magnitude star that was not on it, less than a degree from the computed place; the next two nights it had moved as Le Verrier's planet should[34][35].

*Figure caption:* **Uranus, Neptune and the orbit Le Verrier computed, 1781 to 1850.** Left, the orbits seen from above at true scale (astronomical units; positions from the DE440 ephemeris[36]); dashed amber, the orbit Le Verrier computed from his elements[34]. The amber arrow points from Uranus to Neptune, along Neptune's pull; its strength relative to the Sun's is printed, 1.7 × 10⁻⁴ at its largest, in 1822, when the two planets passed 10.8 AU apart. Before then Neptune pulled Uranus forward along its orbit, after it held it back. Right, how far Uranus strays in longitude from the best orbit without Neptune fitted on 1781–1820, as Bouvard's tables were: the old sightings come out 2′11″ off in 1690, the planet is on its tables until the 1820s, then falls behind, −2′37″ by 1845. This curve is our reconstruction with DE440, not the observations of the time, which scattered by ten seconds of arc or more. Click to pause.

$${\ddot{\vec r} = -\frac{G M_\odot\,\vec r}{r^3} + G M_N\left(\frac{\vec r_N - \vec r}{|\vec r_N - \vec r|^3} - \frac{\vec r_N}{r_N^3}\right)}$$

**Newton's law for Uranus, seen from the Sun.** r is Uranus's position measured from the Sun and r_N Neptune's; the first term is the Sun's pull, the bracket Neptune's pull on Uranus minus its pull on the Sun, which moves too (Jupiter and Saturn add terms of the same form). Le Verrier solved it backwards: from the observed wandering of r he sought the mass M_N and the orbit of r_N. We solve it forwards, with the planets' masses of DE440[36] and the Sun's G M as Gauss's constant gives it[39]: with Neptune the integrated Uranus follows DE440's to 0.1″, without it no orbit can.

*Figure caption:* **Uranus explained four ways.** Its heliocentric longitude minus the best orbit, 1690 to 1846, in our reconstruction with DE440[36]. Blue: no Neptune, fitted on 1781–1820 (0.5″ there, −2′37″ in 1845). Grey dashed: no Neptune, fitted on every year; the best orbit still misses by up to 80″, the dilemma Bouvard faced[37]. Amber: with Le Verrier's planet, his elements and mass[34], fitted on every year: within 39″, close to what the observations of the time could tell. Teal: with Neptune, zero.

*Figure caption:* **Where Le Verrier said, where Galle found it.** The sky along the ecliptic on 23 September 1846. Le Verrier's elements give the place Encke computed for that night, 324°58′; Galle's planet was at 325°52.75′ and 31.9′ south of the ecliptic[34]: 54′ away, less than two full Moons. Today's ephemeris DE440 puts Neptune on Galle's point (ring)[36]; Galle's three nights, measured against the star Piazzi XXI 344, agree with it to 5″ or better.

**Right place, wrong orbit, and why that is no accident.** Le Verrier's planet was not quite Neptune: his orbit had a semi-major axis of 36 AU and put the planet 33.06 AU from the Sun in 1847, where Neptune was 30.01 AU away; his mass, 1/9,300 of the Sun's, is 2.1 times Neptune's, 1/19,412; his longitude for 1847 is 62′ short[34][36]. Adams's orbit was further off still[37]. What Uranus's wandering fixes best is where the pulling planet was around 1822, when it pulled hardest: Le Verrier's planet stood 2.4° from Neptune then. His larger orbit carried it more slowly, 49° to 1846 against Neptune's 52°, and the two ended less than a degree apart; a farther, heavier planet pulls much as a nearer, lighter one does in the same direction. The direction came from the law; the distance could not yet be pinned down from two minutes of arc. Later, a Planet X beyond Neptune was sought in the residuals of Uranus and Neptune; they came from an error in Neptune's mass, and vanished once Voyager 2 weighed it in 1989[38].

**Where G is in this.** Le Verrier computed with Newton's law of universal gravitation, F = G m₁m₂/r², the law whose constant Cavendish measured. He did not need G in kilograms: in the law each mass appears multiplied by G, and for the Sun that product was already known from the planets' periods and distances, as Gauss's constant k (k² = G M☉, in astronomical units and days)[39]; his planet's mass came out as a fraction of the Sun's. The constant that sets how hard two lead balls in a wooden case pull each other is the one that sets how hard the Sun holds Uranus, and the one with which a planet was found where nobody had looked before. G's fifth decimal is uncertain; the law it belongs to found Neptune, and steers every spacecraft.

**What would have vindicated the alternative:** no planet near the computed place on 23 September 1846, or a wandering of Uranus that no added mass, anywhere, could explain. Galle found the planet on the first night he looked[35].

**See also**[Math](/ai/math.md)[Curvature](/ai/kappa.md)[Rotation](/ai/rot.md)[Gravity](/ai/grav.md)[Foucault](/ai/fou.md)[Orbit](/ai/orb.md)[Satellites](/ai/sat.md)[Refraction](/ai/ref.md)[Results](/ai/results.md)

## Sources for this tab

1. [1] Bureau International des Poids et Mesures, [*The International System of Units (SI)*](https://www.bipm.org/en/publications/si-brochure), 9th edition (2019, updated 2022): the seven defining constants (Δν_Cs, c, h, e, k, N_A, K_cd) and the base units they fix, in force since 20 May 2019 (26th CGPM, Resolution 1).
2. [2] NIST, [CODATA Internationally recommended 2022 values of the fundamental physical constants](https://physics.nist.gov/cuu/Constants/): Newtonian constant of gravitation G = 6.674 30(15) × 10⁻¹¹ m³ kg⁻¹ s⁻², relative standard uncertainty 2.2 × 10⁻⁵.
3. [3] G. Galilei, *Dialogo sopra i due massimi sistemi del mondo* (Florence, 1632), Second Day: Salviati's cabin below decks of a ship moving uniformly, where no experiment shows whether the ship moves or stands still.
4. [4] I. Newton, *Philosophiæ Naturalis Principia Mathematica* (London, 1687): “Axiomata, sive leges motus” (the three laws); Book III, Proposition IV (the Moon is kept in its orbit by the force of gravity, compared with the fall of bodies at the surface) and Propositions XIII–XV (Kepler's laws from the inverse square).
5. [5] G. Coriolis, “Mémoire sur les équations du mouvement relatif des systèmes de corps”, *Journal de l'École polytechnique* 15 (1835) 142–154: the compound centrifugal force, now called the Coriolis force, in a rotating frame.
6. [6] J. Kepler, *Astronomia nova* (Prague, 1609): elliptical orbits and the law of areas; *Harmonices mundi* (Linz, 1619), Book V: the squares of the periods as the cubes of the mean distances.
7. [7] H. Cavendish, “Experiments to determine the Density of the Earth”, *Philosophical Transactions of the Royal Society* 88 (1798) 469–526: the torsion balance with lead spheres, from which G follows.
8. [8] G. Petit, B. Luzum (eds.), [*IERS Conventions (2010)*, IERS Technical Note 36](https://www.iers.org/IERS/EN/Publications/TechnicalNotes/tn36.html), table 1.1: GM⊕ = 3.986 004 418 × 10¹⁴ m³/s², nominal mean angular velocity ω = 7.292 115 × 10⁻⁵ rad/s.
9. [9] H. Moritz, “Geodetic Reference System 1980”, *Journal of Geodesy* 74 (2000) 128–133: equatorial radius 6 378 137 m, polar radius 6 356 752 m, normal gravity 9.780 326 7715 m/s² at the equator and 9.832 186 3685 m/s² at the poles; mean radius 6 371.0088 km.
10. [10] C. Doppler, “Über das farbige Licht der Doppelsterne und einiger anderer Gestirne des Himmels”, *Abhandlungen der königlich böhmischen Gesellschaft der Wissenschaften* 2 (1842) 465–482.
11. [11] R. Descartes, *La Dioptrique* (Leiden, 1637), Discours second: the law of refraction in sines, found earlier by W. Snellius (about 1621, unpublished) and by Ibn Sahl (984) for lenses.
12. [12] 3rd Conférence Générale des Poids et Mesures (1901), Declaration on the unit of mass and the definition of weight: standard acceleration of gravity g_n = 980.665 cm/s², “the value already stated in the laws of some countries”.
13. [13] D. R. Williams, [Moon Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html), NASA Goddard (NSSDCA): semi-major axis 384 400 km, sidereal orbit period 27.3217 days, Earth/Moon mass ratio 81.3.
14. [14] C. Huygens, *Horologium oscillatorium* (Paris, 1673): the period of a pendulum and its relation to the fall of bodies, T = 2π√(L/g) for small swings, and (Part V) the theorems on centrifugal force, v²/r, worked out in *De vi centrifuga* (1659, published 1703).
15. [15] S. Stevin, *De Beghinselen der Weeghconst* (Leiden, 1586): equilibrium of forces on an inclined plane (the “wreath of spheres”), and the triangle of forces.
16. [16] G. Atwood, *A Treatise on the Rectilinear Motion and Rotation of Bodies* (Cambridge, 1784): the machine of two masses over a pulley, to slow down and time uniformly accelerated motion.
17. [17] H. C. Ørsted, *Experimenta circa effectum conflictus electrici in acum magneticam* (Copenhagen, 1820): a current in a wire turns a compass needle.
18. [18] H. A. Lorentz, *Versuch einer Theorie der electrischen und optischen Erscheinungen in bewegten Körpern* (Leiden, 1895): the force on a charge moving in electric and magnetic fields.
19. [19] P. Alken et al., “International Geomagnetic Reference Field: the thirteenth generation”, *Earth, Planets and Space* 73 (2021) 49: the horizontal intensity of the field, about 15 to 25 µT at mid-latitudes.
20. [20] EN 1993-1-1 (Eurocode 3), Design of steel structures, § 3.2.6: density of structural steel ρ = 7,850 kg/m³.
21. [21] G. Galilei, *Discorsi e dimostrazioni matematiche intorno a due nuove scienze* (Leiden, 1638), Fourth Day: a projectile thrown horizontally describes a semi-parabola; the range is largest at 45°.
22. [22] *U.S. Standard Atmosphere, 1976* (NOAA, NASA, USAF, Washington, 1976): density of air at sea level 1.2250 kg/m³.
23. [23] S. F. Hoerner, *Fluid-Dynamic Drag* (Hoerner, 1965), chapter 3: drag coefficient of a smooth sphere about 0.47 below the critical Reynolds number (≈ 3 × 10⁵; our ball: 1.6 × 10⁵).
24. [24] W. C. Marlow, *The Physics of Pocket Billiards* (Marlow Advanced Systems Technologies, 1995): ball-ball contact lasts between 0.1 and 0.6 ms, less at higher speed; measurements of 0.25 to 0.3 ms by Sorokin, quoted by D. Alciatore, [“Ball contact time”](https://drdavepoolinfo.com/FAQ/ball/contact-time/) (Dr. Dave Pool Info).
25. [25] Federal Aviation Administration, [Advisory Circular 150/5345-27F, *Specification for Wind Cone Assemblies*](https://www.faa.gov/documentLibrary/media/Advisory_Circular/150-5345-27F-Wind-Cone.pdf) (15 December 2021): size 1, 8 ft (2.5 m) long with an 18-inch (0.45 m) throat; the taper “must be designed to cause the windsock to fully extend when exposed to a wind of 15 knots”; the frame holds the throat open and keeps the sock rigid for three-eighths of its length; it must move freely in a wind of 3 knots or more (§§ 3.2.2, 3.3, 3.5).
26. [26] R. L. Comer and S. Levy, “Deflections of an inflated circular-cylindrical cantilever beam”, *AIAA Journal* 1 (1963) 1652–1655: an inflated fabric tube at pressure p wrinkles at a bending moment π p r³/2 and collapses at π p r³.
27. [27] International Civil Aviation Organization, *Annex 14 to the Convention on International Civil Aviation, Aerodromes*, Volume I, § 5.1.1, Wind direction indicators: a truncated cone of fabric, white or orange, or five alternate bands of two colours.
28. [28] A. S. Mackenzie, [*The Laws of Gravitation: memoirs by Newton, Bouguer and Cavendish, together with abstracts of other important memoirs*](https://archive.org/details/lawsofgravitatio00mackrich) (New York, American Book Company, 1900), pp. 115–140: the results of Reich (1838, 1852), Baily (1843), Cornu and Baille (1873), Jolly (1881), Wilsing (1889), Poynting (1891), Boys (1895), Eötvös and Braun (1896), Richarz and Krigar-Menzel (1898).
29. [29] P. R. Heyl, [“A redetermination of the constant of gravitation”](https://nvlpubs.nist.gov/nistpubs/jres/5/jresv5n6p1243_A2b.pdf), *Bureau of Standards Journal of Research* 5 (1930) 1243–1290: G = 6.670 × 10⁻⁸ cgs.
30. [30] P. R. Heyl and P. Chrzanowski, [“A new determination of the constant of gravitation”](https://nvlpubs.nist.gov/nistpubs/jres/29/jresv29n1p1_A1b.pdf), *Journal of Research of the National Bureau of Standards* 29 (1942) 1–31: G = (6.673 ± 0.003) × 10⁻⁸ cgs.
31. [31] P. J. Mohr, D. B. Newell, B. N. Taylor and E. Tiesinga, [“CODATA recommended values of the fundamental physical constants: 2022”](https://arxiv.org/abs/2409.03787), *Reviews of Modern Physics* 97 (2025) 025002, section XIV and Table XXX: the sixteen measurements of G (1982–2018) used as input data, G independent of all other constants, uncertainties multiplied by 3.9; G = 6.674 30(15) × 10⁻¹¹ m³ kg⁻¹ s⁻².
32. [32] K. Kuroda, “Does the time-of-swing method give a correct value of the Newtonian gravitational constant?”, *Physical Review Letters* 75 (1995) 2796–2798: the anelasticity of the torsion fibre biases the swing method.
33. [33] B. Luzum et al., “The IAU 2009 system of astronomical constants: the report of the IAU working group on numerical standards for Fundamental Astronomy”, *Celestial Mechanics and Dynamical Astronomy* 110 (2011) 293–304, table 1: heliocentric gravitational constant GM☉ = 1.327 124 420 99(10) × 10²⁰ m³ s⁻² (TCB-compatible).
34. [34] J. F. Encke, letter of 26 September 1846, [*Astronomische Nachrichten* 25 (1847) No. 580, cols. 49–52](https://adsabs.harvard.edu/full/1846AN.....25...49E): Le Verrier's elements (Comptes rendus, 31 August 1846), Galle's observations of 23–25 September 1846 against the star Piazzi XXI 344, the observed and computed places.
35. [35] “Account of the discovery of the planet of Le Verrier at Berlin” (from Encke's notice in Schumacher's circular), [*Monthly Notices of the Royal Astronomical Society* 7 (1846) 153](https://adsabs.harvard.edu/full/1846MNRAS...7..153G) (it prints the mass as 1/3900, a misprint for the 1/9300 of the Nachrichten).
36. [36] R. S. Park, W. M. Folkner, J. G. Williams and D. H. Boggs, “The JPL Planetary and Lunar Ephemerides DE440 and DE441”, *Astronomical Journal* 161 (2021) 105; the masses of [gm_de440.tpc](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/gm_de440.tpc) (NAIF): Neptune 1/19 412 of the Sun.
37. [37] M. Grosser, *The Discovery of Neptune* (Cambridge, Mass., Harvard University Press, 1962): Uranus before 1781, Bouvard's tables (1821), the work of Adams and Le Verrier, the search at Berlin and Cambridge.
38. [38] E. M. Standish, “Planet X: no dynamical evidence in the optical observations”, *Astronomical Journal* 105 (1993) 2000–2006: the residuals of Uranus disappear with Neptune's mass measured by Voyager 2.
39. [39] C. F. Gauss, *Theoria motus corporum coelestium in sectionibus conicis solem ambientium* (Hamburg, 1809), § 1: the constant k = 0.017 202 098 95, k² = G M☉ in astronomical units, days and solar masses.
