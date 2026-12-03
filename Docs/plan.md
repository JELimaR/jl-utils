# jl-utlts 2.0.0

## Estado

| Módulo | Estado |
| ------ | ------ |
| `Tree` | sin cambios |
| `CollectionsUtilsFunctions` | sin cambios |
| `RandomSource` (`createRandomSource`, `hashSeed`, `gaussian`, `IRandomSource`) | **nuevo**: viene de `jl-sprt-core/src/Random.ts`, mismas secuencias |
| `Range` | **nuevo** |
| `WeightedRandom` | **nuevo** |
| `Statistics` | **nuevo** |
| `RandomNumberGenerator` | **eliminado** (lo reemplaza `RandomSource`) |
| `Graph` | **nuevo** |
| `Vector`, `Matrix` | **nuevos** |

Todas las funciones que usan azar reciben un `randFunction: () => number` con el
contrato de `Math.random()` (valores en `[0, 1)`), y `Math.random` es el valor por
defecto. `IRandomSource.next` cumple ese contrato, así que cualquier fuente se puede
pasar directamente:

```ts
const world = createRandomSource(123);
const draw = world.fork('cup').fork('draw');

WeightedRandom.choose(entries, draw.next);
Range.randomInt(1, 6, draw.next);
CollectionsUtilsFunctions.getInstance().shuffled({ array, randFunction: draw.next });
```

## Graph, Vector y Matrix

```ts
const deps = new Graph<{ id: string }>({ directed: true });   // por defecto: no dirigido
deps.addNode({ id: 'utils' }).addNode({ id: 'core' }).addEdge('utils', 'core');
deps.topologicalSort();            // ['utils', 'core']
deps.shortestPath('utils', 'core'); // { path, distance } (Dijkstra, pesos >= 0)
// también: neighbors, inNeighbors, degree, bfs, dfs, connectedComponents, hasCycle

const v = Vector.of(3, 4);          // inmutable, n dimensiones
v.norm(); v.normalize(); v.dot(w); v.cross(w) /* 3D */; v.angle(w); v.lerp(w, t);

const m = new Matrix([[1, 2], [3, 4]]);   // inmutable
m.multiply(m); m.multiplyVector(v); m.transpose(); m.determinant(); m.inverse();
```

Graph recorre todo en orden de inserción, así que los resultados son deterministas.

## Migración desde 1.x

`RandomNumberGenerator` ya no existe:

| 1.x | 2.0.0 |
| --- | ----- |
| `RandomNumberGenerator.makeRandomFloat(seed)` | `createRandomSource(seed).next` |
| `RandomNumberGenerator.makeRandomInt(seed)` → `rand(N)` | `Range.randomInt(0, N - 1, source.next)` |
| `setSeeder(seed)` + `nextSeed()` (estado global) | `source.fork(key)`: una semilla hija por clave, sin estado global |

**Atención:** el generador es otro, así que la misma semilla da **otra secuencia**.
Todo lo que se haya generado con una semilla en 1.x (idiomas, mapas, etc.) sale
distinto después de migrar.

`createRandomSource` acepta cualquier número finito (también no enteros) o string
como semilla.

---

# Propuesta original

## ¿Qué agregaría a `jl-utils`?

Por lo que ya tienes, veo **cuatro grupos naturales**:

### 1. `RandomNumberGenerator`

Ya lo tienes. (En 2.0.0 lo reemplaza `RandomSource`.)

Relacionado con:

* seeds
* números enteros
* floats
* reproducibilidad

### 2. `CollectionsUtilsFunctions`

Ya lo tienes.

Relacionado con:

* selección
* shuffle
* operaciones probabilísticas sobre colecciones

### 3. `Tree`

Ya lo tienes.

Relacionado con:

* estructuras jerárquicas
* recorridos
* búsqueda
* relaciones padre/hijo

### 4. Un módulo de **Weighted / Probability utilities**

Este sería mi siguiente candidato, y creo que tendría muchísimo sentido para tus proyectos.

Por ejemplo:

```ts
WeightedRandom.choose([
  { value: 'A', weight: 10 },
  { value: 'B', weight: 30 },
  { value: 'C', weight: 60 }
])
```

Y, sobre todo, permitir:

```ts
const random = RandomNumberGenerator.makeRandomFloat(123);

WeightedRandom.choose({
  items,
  weight: item => item.probability,
  randFunction: random
});
```

Esto separaría dos conceptos que ahora estás empezando a mezclar:

```text
RandomNumberGenerator
        │
        │ genera aleatoriedad
        ▼
CollectionsUtilsFunctions
        │
        │ operaciones simples sobre colecciones
        ▼
Probability / WeightedRandom
        │
        │ decisiones ponderadas
        ▼
simulaciones
```

Para `JL-World`, `JL-Lang`, etc., esto puede ser muy útil.

---

## Otro módulo que veo muy útil: `Range`

Algo como:

```ts
Range.randomInt(1, 10, random)
Range.clamp(value, 0, 1)
Range.lerp(0, 100, 0.35)
Range.map(value, 0, 1, 20, 80)
```

Especialmente:

```ts
clamp(x, min, max)
```

es una utilidad que termina apareciendo por todos lados en simulaciones.

Y podrías tener:

```ts
Range.normalize(value, min, max)
Range.denormalize(value, min, max)
```

Esto encaja muchísimo con tu uso recurrente de valores normalizados `0..1`.

---

## También consideraría `Graph`

Pero **no lo agregaría todavía**.

`Tree` representa:

```text
        A
       / \
      B   C
     /
    D
```

Mientras que un `Graph` permitiría:

```text
A ─── B
│   ╱ │
│  ╱  │
C ─── D
```

Puede ser útil posteriormente para:

* redes
* relaciones
* dependencias
* rutas
* conocimiento
* organizaciones

Pero es bastante más grande conceptualmente. No creo que `jl-utils` necesite convertirse ahora en una librería de estructuras de datos general.

---

### Mi prioridad sería

Si quieres mantener `jl-utils` **pequeña y realmente reutilizable**, yo iría:

| Prioridad | Módulo           | Utilidad |
| --------- | ---------------- | -------- |
| 1         | `Range`          | ⭐⭐⭐⭐⭐    |
| 2         | `WeightedRandom` | ⭐⭐⭐⭐⭐    |
| 3         | `Statistics`     | ⭐⭐⭐⭐     |
| 4         | `Graph`          | ⭐⭐⭐      |
| 5         | `Matrix/Vector`  | ⭐⭐⭐      |

Y **Statistics** también puede ser muy interesante para tus simulaciones:

```ts
mean()
median()
variance()
standardDeviation()
min()
max()
sum()
weightedMean()
```

Pero evitaría meter funciones matemáticas arbitrarias en `jl-utils`. La regla que usaría es:

> **Una utilidad debería ser pequeña, genérica y aparecer razonablemente en varios proyectos.**

Eso hace que `Tree + Collections + RNG + Range + WeightedRandom` sea un núcleo bastante coherente, en lugar de terminar creando un cajón de sastre de funciones auxiliares.
