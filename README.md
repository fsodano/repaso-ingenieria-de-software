# Repaso de Ingeniería de Software

Este repo es un repaso de los conceptos de ingeniería de software que creo que un developer debería tener como base fundamental para trabajar en un equipo de software moderno.

El ejemplo es un caso chico y completo, aplicar un cupón a una orden, y sobre eso se van cubriendo arquitectura, testing, CI, Docker e infraestructura.

También se cubren tópicos como diseño de APIs, microservicios, secret management, deployments, infraestructura como código, observability y seguridad.

## Índice

1. [Fundamentos y arquitectura del código](#1-fundamentos-y-arquitectura-del-código)
   - [Entidades](#11-entidades)
   - [Casos de uso](#12-casos-de-uso)
   - [Gateways](#13-gateways)
   - [Presenters](#14-presenters)
   - [Composition root](#15-composition-root)
2. [Testing](#2-testing)
   - [Las capas de afuera se testean con integración](#21-las-capas-de-afuera-se-testean-con-integración)
   - [Estrategia de testing automatizado](#22-estrategia-de-testing-automatizado)
   - [La pirámide de tests](#23-la-pirámide-de-tests)
3. [Diseño de APIs](#3-diseño-de-apis)
   - [El modelo de madurez de Richardson](#31-el-modelo-de-madurez-de-richardson)
   - [OpenAPI](#32-openapi)
4. [Arquitectura de alto nivel](#4-arquitectura-de-alto-nivel)
   - [Microservicios vs SOA](#41-microservicios-vs-soa)
   - [Blue/green deployments](#42-bluegreen-deployments)
5. [DevOps](#5-devops)
   - [Shift-left](#51-shift-left)
   - [CI/CD](#52-cicd)
   - [Secret management](#53-secret-management)
6. [Infraestructura](#6-infraestructura)
   - [Docker](#61-docker)
   - [Infraestructura como código con Pulumi](#62-infraestructura-como-código-con-pulumi)
7. [Observabilidad y SRE](#7-observabilidad-y-sre)
   - [SLI, SLO y error budget](#71-sli-slo-y-error-budget)
   - [Logs, métricas y trazas](#72-logs-métricas-y-trazas)
8. [Seguridad](#8-seguridad)
   - [OWASP Top 10](#81-owasp-top-10)

## 1. Fundamentos y arquitectura del código

Varios de estos tópicos los cubro en [Clase 19 - Arquitectura + IA](https://www.youtube.com/watch?v=RltjVf7PaPA).

Para SOLID, [SOLID principles around you](https://trekhleb.medium.com/solid-principles-around-you-6db2f0e12139) - a mí siempre me sirvió para reforzar el contenido.

[The Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html) - un par de cosas:

![Los cuatro círculos de Clean Architecture: entidades en el centro, casos de uso, adaptadores de interfaz y frameworks](docs/clean-architecture.png)

Las flechas apuntan para adentro: la capa de afuera conoce a la de adentro, la de adentro no sabe que la de afuera existe. Traducido a este repo:

| Capa de la imagen | Qué hay adentro | En este repo |
| --- | --- | --- |
| Enterprise Business Rules (el círculo amarillo) | Reglas que no cambian porque cambió la pantalla o la base de datos | `Order`, `OrderItem` y `Coupon` en `src/domain/` |
| Application Business Rules (rojo) | El flujo de la aplicación: orquestar entidades y pedirle datos a otros | `ApplyCouponUseCase`, `GetOrderUseCase` y los puertos en `src/application/ports/` |
| Interface Adapters (verde) | Traducir entre el mundo de afuera y el de adentro | `CheckoutController`, `ApplyCouponHttpMapper`, `OrderHttpMapper` y `MySQLOrderMapper` |
| Frameworks & Drivers (azul) | Lo reemplazable: Express, MySQL, Azure | `MySQLOrderRepository`, `MySQLCouponRepository`, `Express.App.ts` y el cliente de MySQL |

### Nombres que uso yo vs los de la imagen

La imagen de ejemplo usa el vocabulario de Uncle Bob. Los nombres son lo de menos: lo que importa es que se cumplan las reglas, que las dependencias apunten para adentro y que la lógica no dependa del framework ni de la base de datos. Los equivalentes en este repo, para que se entienda:

- **Entities** -> entidades. `Order` y `Coupon`, en `src/domain/`.
- **Use Case Input Port** + **Use Case Interactor** -> `IApplyCouponUseCase` es el puerto de entrada (la interfaz) y `ApplyCouponUseCase` es el interactor (la clase que la implementa, en `ApplyCoupon.UseCase.ts`).
- **Gateways** (repositorios) -> `OrderRepository` y `CouponRepository`. Repository es el nombre que se usa cuando el gateway accede a datos; si el gateway le pega a Stripe, se llama `PaymentGateway` y no `PaymentRepository`.
- **Presenters** -> `Mapper`. En la imagen el interactor le pasa el resultado al presenter. Acá no: el caso de uso devuelve un `ApplyCouponOutputDTO` y el controller usa `ApplyCouponHttpMapper` para convertirlo en status y body. Mapper, además, es más amplio que presenter: `MySQLOrder.Mapper.ts` traduce filas de MySQL a `Order` adentro del repositorio, y el de cupón ni lo necesita, mapea una sola fila en el repo mismo.
- **Frameworks & Drivers** -> la base de datos y el server. `MySQLOrderRepository` y `MySQLCouponRepository` son las clases que hablan con MySQL, y `Express.App.ts` es el server HTTP.

Y el repo no separa la capa verde de la azul: las dos viven en `src/infrastructure/`. El controller y los mappers son adaptadores (verde), los `MySQL*Repository` son driver (azul). Si esto crece (por ejemplo, varios métodos de persistencia o varios métodos de presentación, no sólo HTTP sino también CLI), lo normal es partirlo en `adapters/` y `drivers/`.

### 1.1 Entidades

Las entidades que son lo que va en el medio, van con unit tests. Acá nada va mockeado, lo que vos testeás (el SUT o Subject Under Test) se puede instanciar sin dependencias, o sea `new ObjetoDelDominio()` y le podés pasar los valores que quieras y lo podés testear sin tener que mockear nada porque son POCOs (Plain Old C# Objects), este es el único lugar donde por lo general ponés unit tests. Los objetos de esta capa mantienen su propio estado y ofrecen métodos para cambiarse. Si los objetos no tienen comportamiento (sólo datos) entonces son una bolsa de datos/es un [dominio anémico](https://martinfowler.com/bliki/AnemicDomainModel.html).

### 1.2 Casos de uso

El caso de uso es la capa que orquesta la aplicación. Pide la orden, pide el cupón, se fija si el cupón aplica, lo aplica y guarda. No sabe si el pedido llegó por HTTP ni si la respuesta va a salir en JSON.

En el repo está partido en dos: `IApplyCouponUseCase` es la interfaz (`IApplyCoupon.UseCase.ts`) y `ApplyCouponUseCase` la clase que la implementa (`ApplyCoupon.UseCase.ts`).

```ts
export interface IApplyCouponUseCase {
  execute(input: ApplyCouponInputDTO): Promise<ApplyCouponOutputDTO>;
}
```

El `CheckoutController` vive afuera, en la capa verde (Interface Adapters, `src/infrastructure/http/`), y depende de `IApplyCouponUseCase`, no de `ApplyCouponUseCase`. La flecha de la dependencia apunta para adentro, como en la imagen: la capa de afuera puede nombrar a la de adentro, nunca al revés. Si mañana querés otra versión del caso de uso (una que además sume puntos de fidelidad, ponele), la enchufás y el controlador no se entera.

### 1.3 Gateways

Adentro de la clase del caso de uso no vas a encontrar un `new MySQLCouponRepository(db)`. Encontrás esto:

```ts
constructor(
  private readonly orderRepo: OrderRepository,
  private readonly couponRepo: CouponRepository,
) {}
```

`OrderRepository` y `CouponRepository` son interfaces que viven en `src/application/ports/`. El caso de uso dice "necesito algo que, dado un código, me devuelva un cupón o null" y no le importa de dónde sale. A eso Uncle Bob lo llama **Gateway** en la imagen: el enchufe por donde entra y sale la data de tu aplicación. Un repositorio es el caso más común, pero también es gateway un cliente de una API externa (una pasarela de pagos, un servicio de mails, el clima).

La implementación concreta vive en `src/infrastructure/persistence/`, en `MySQLCouponRepository`. Ahí sí se sabe que el descuento viene en una columna `percent_off`, que `expires_at` hay que convertirlo a `Date` y que `min_subtotal` puede venir `null`. Ese archivo traduce fila de MySQL -> `Coupon`, y eso es justo el trabajo que el caso de uso no tiene por qué conocer.

Un detalle lindo de cómo está armado: cuando el cupón no existe, el caso de uso devuelve `status: "INVALID_COUPON"`, y que eso salga como 400 lo decide el mapper, del lado de HTTP.

### 1.4 Presenters

En Clean Architecture la salida la arma un presenter: el interactor le pasa el resultado y el presenter formatea la respuesta. Acá no hay presenter. El caso de uso devuelve un `ApplyCouponOutputDTO` y el controller le pide a `ApplyCouponHttpMapper` el status y el body:

```ts
const outputDTO = await this.applyCouponUseCase.execute(inputDTO);
return this.applyCouponMapper.mapToHttpResponseDTO(orderId, outputDTO);
```

El caso de uso no conoce HTTP ni JSON, y el mapper vive en infraestructura.

Construir el presenter adentro del caso de uso, con un `new ApplyCouponJSONPresenter()`, sería peor: el caso de uso pasaría a saber que la respuesta es JSON. Se resuelve igual que el repositorio, inyectándolo por constructor, y conviene cuando hay más de un consumidor. Con uno solo, el DTO alcanza.

### 1.5 Composition root

Hay un único archivo que nombra las implementaciones concretas, `src/CompositionRoot.ts`:

```ts
export function buildCheckoutController(db: MySQLClient): CheckoutController {
  const orderRepository = new MySQLOrderRepository(db);
  const couponRepository = new MySQLCouponRepository(db);
  const applyCouponUseCase = new ApplyCouponUseCase(
    orderRepository,
    couponRepository,
  );
  const getOrderUseCase = new GetOrderUseCase(orderRepository);

  return new CheckoutController(
    applyCouponUseCase,
    getOrderUseCase,
    new ApplyCouponHttpMapper(),
    new OrderHttpMapper(),
  );
}
```

Si cambiás MySQL por Postgres, o el mapper de HTTP por el de gRPC, tocás este archivo y las clases nuevas. El caso de uso no se entera, y sus tests tampoco.

## 2. Testing

### 2.1 Las capas de afuera se testean con integración

El unit test del caso de uso no te dice si el mapper traduce bien. Mirá este caso concreto del repo: el body HTTP trae `code` y `ApplyCouponHttpMapper.mapToInputDTO` lo convierte a `couponCode`. Si alguien rompe ese mapeo, los cinco tests del caso de uso siguen en verde, porque le pasan el DTO ya armado. El bug aparece recién cuando un cliente manda el body real.

Para eso están los tests de integración: el controlador, el caso de uso y el mapper corren como en producción, y lo único que se reemplaza es la base de datos o la API externa. Acá lo hacemos con supertest contra la app de Express entera:

```ts
const res = await request(app)
  .post("/orders/o-404/coupon")
  .send({ code: "LAUNCH10" });

expect(res.status).toBe(404);
expect(res.body.message).toBe('Order "o-404" was not found.');
```

(ese es el test real, está en `tests/infrastructure/Checkout.Api.test.ts` y corre con `npm test`; el server lo levantás con `npm run dev`)

La diferencia con el unitario es qué dejás real. En el unitario del caso de uso, los repositorios son dobles en memoria, como los de `tests/support/InMemory.Repositories.ts`, y afuera no se toca nada. En el de integración, el controller, el mapper y el caso de uso son los mismos que corren en producción; lo único que no es real es la base de datos.

El coverage sube rápido con pocos tests de integración, porque cada uno atraviesa controlador, mapper, caso de uso y entidades de una. Tres requests (404, 400, 200) te cubren el controlador entero y las tres ramas del mapper. Conseguir eso con unitarios te obliga a mockear el caso de uso, el mapper y el request, y ni así probás que el controlador le pase al caso de uso lo que el caso de uso espera.

El SQL se prueba como consecuencia de lo anterior, no aparte: el test de integración le pega al controlador, el controlador llama al caso de uso, el caso de uso al repositorio y el repositorio a la base de datos (acá al cliente en memoria, en un proyecto real a MySQL). No tenés que sentarte a decidir qué queries testear.

La excepción es cuando no usás ORM y escribís las queries a mano en un dialecto específico de SQL, por performance por ejemplo. Ahí sí querés una base de datos de verdad, tipo un contenedor de MySQL en CI o Testcontainers, porque el dialecto es justamente lo que estás probando.

### 2.2 Estrategia de testing automatizado

Entidades y casos de uso van al 100%. Son rápidos, no tienen I/O y ahí vive la lógica que te puede costar plata: un cupón que se aplica dos veces, un total que queda negativo, un descuento sobre una orden ya pagada.

Las capas de afuera no deberían tener como objetivo el 100%, es una *vanity metric*. El coverage de un controller sube fácil con tests que repiten la implementación y se rompen en cada refactor sin haber encontrado un bug. De esas capas quiero los caminos de respuesta del endpoint (404, 400, 200) y que cada campo que ve el cliente salga bien. El resto lo cubre el test de integración.

### 2.3 La pirámide de tests

![Pirámide de tests: unitarios en la base, integración en el medio, E2E arriba y los manuales en la punta](docs/testing-pyramid.png)

La base son los unitarios, corren en milisegundos y los querés en cada commit, incluso local. El medio son los de integración, unos segundos cada uno, van en el pipeline en cada push. Arriba los E2E, que levantan todo y tardan minutos: pocos, uno por flujo crítico (login, checkout, pago).

Los manuales están en la nube de la punta y no son un nivel de la pirámide: son lo que hacés cuando la automatización no llega. Un test exploratorio no sigue un guion, la persona usa la app buscando lo que a los tests no se les ocurrió. Cuando encontrás un bug así, lo que sigue es bajarlo a un test automático en el nivel que corresponda; si no, lo volvés a encontrar de casualidad la próxima vez.

El error clásico es la pirámide invertida: diez E2E, tres de integración y unitarios de adorno. Pasa porque el E2E parece que prueba todo. Prueba que el sistema anda, sí, pero cuando falla no te dice dónde: un E2E rojo te avisa que el checkout está roto, no que cambió el nombre de un campo. Y encima tarda, así que nadie lo corre antes de commitear.

## 3. Diseño de APIs

### 3.1 El modelo de madurez de Richardson

El [Richardson Maturity Model](https://martinfowler.com/articles/richardsonMaturityModel.html) lo armó Leonard Richardson y Fowler lo explicó en un post. Descompone REST en tres pasos y sirve para ubicar una API según qué parte de HTTP usa de verdad.

- **Nivel 0. HTTP como transporte.** Un solo endpoint y un solo verbo, normalmente POST, con la operación en el body. Es RPC con HTTP abajo: SOAP, XML-RPC, o un `POST /api` que hace todo. Cuando algo sale mal, el error viene adentro de un 200.
- **Nivel 1. Recursos.** Cada cosa tiene su URI (`/doctors/mjones`, `/slots/1234`), pero seguís mandando todo con POST.
- **Nivel 2. Verbos y códigos.** GET para leer, POST o PUT para modificar, DELETE para borrar, y el status code dice qué pasó: 201 con `Location` cuando creaste algo, 409 cuando otro lo modificó primero. El GET importa porque es seguro: no cambia nada, se puede repetir y cachear.
- **Nivel 3. Hypermedia.** La respuesta trae links con lo que podés hacer después (`cancel`, `addTest`), así el cliente no arma URLs a mano y el server puede cambiar su esquema sin romper a nadie. Es lo que se conoce como HATEOAS.

Sobre "RESTful": Fowler aclara que el modelo no es una definición de niveles de REST y que Fielding considera el nivel 3 como condición para llamarla REST. En la práctica, lo que más vas a ver son APIs de nivel 2, y para integrar sistemas muchas veces alcanza.

En este repo las rutas son recursos, y la API llega al nivel 3. `GET /orders/o-1` devuelve la orden con sus totales y un bloque `_links`: `self` siempre, y `applyCoupon` cuando la orden está pendiente. `POST /orders/o-1/coupon` con `{"code": "LAUNCH10"}` aplica el cupón y devuelve los totales con el link de vuelta a la orden. El cliente lee `applyCoupon` del GET en vez de armar la URL a mano, y si mañana esa ruta cambia, no se entera.

### 3.2 OpenAPI

OpenAPI es el formato estándar para describir una API HTTP: rutas, parámetros, bodies y respuestas, con sus tipos. Sirve para generar clientes y documentación, y para que quien consume la API no tenga que preguntarte qué devuelve cada endpoint.

Acá los schemas están una sola vez, en `Checkout.HttpSchema.ts`, escritos con zod. El mismo schema valida el body en el borde (si falta `code`, la respuesta es 400 antes de llegar al controller) y genera el documento con [`@asteasolutions/zod-to-openapi`](https://www.npmjs.com/package/@asteasolutions/zod-to-openapi). El server lo sirve en `GET /openapi.json` y `npm run openapi` lo escribe en `docs/openapi.json`, así el contrato no se desincroniza del código.

La validación en el borde es lo que evita que un body raro llegue al caso de uso: zod parsea, si falla responde 400, y lo que sigue ya tiene el tipo correcto.

## 4. Arquitectura de alto nivel

### 4.1 Microservicios vs SOA

SOA es la idea de armar el sistema con servicios grandes que se comunican por un bus (ESB), muchas veces con una base de datos compartida y governance centralizado. Microservicios es la versión más chica y descentralizada: cada servicio es dueño de un dominio, se deploya solo y expone un contrato; la comunicación es HTTP o mensajería, sin bus en el medio.

La diferencia que más duele es la base de datos. Si dos servicios comparten tablas, cualquier cambio de esquema rompe al otro y no podés deployar uno sin el otro: eso es un monolito distribuido con más pasos. Microservicios de verdad implican una base de datos por servicio, y aceptar duplicación de datos y consistencia eventual.

El costo es operativo. Aunque cada servicio sea chico, ahora tenés N deploys, tracing distribuido, versionado de contratos y latencia de red entre cosas que antes eran una llamada en memoria. Por eso un monolito modular bien separado, como este repo, suele ser el punto de partida correcto: separás en servicios cuando el dominio o el equipo lo piden, no antes.

### 4.2 Blue/green deployments

Deployar no es pisar la versión vieja con la nueva y cruzar los dedos. Blue/green significa tener dos entornos iguales: blue corre la versión actual y green la nueva. Deployás en green, corrés los health checks y los smoke tests ahí, y cuando está sano movés el router. Si algo falla, volvés el router a blue, que sigue levantado.

```mermaid
flowchart LR
    U[Usuarios] --> R[Router]
    R -->|"tráfico live"| B["Blue (v1)"]
    R -.->|"después del switch"| G["Green (v2)"]
```

```mermaid
sequenceDiagram
    autonumber
    participant CI as Pipeline
    participant R as Router
    participant B as Blue v1
    participant G as Green v2
    Note over B: recibe el 100% del tráfico
    CI->>G: deploy de la imagen nueva
    CI->>G: health check y smoke tests
    alt Green responde bien
        CI->>R: mueve el tráfico a Green
        R-->>G: 100% del tráfico
        Note over B: queda apagado, listo para rollback
    else Green falla
        CI->>R: deja el tráfico en Blue
        Note over G: se descarta
    end
```

La parte que se olvida es la base de datos. Mientras dura el switch, las dos versiones corren contra la misma base de datos, así que los cambios de esquema tienen que ser compatibles con las dos: agregás columnas, deployás el código que las usa, y recién después borrás las viejas. Si el cambio no es compatible, blue/green no te salva.

Canary es la variante gradual: en vez de mover todo el tráfico, mandás un 5% a la versión nueva y mirás los SLIs; si no se rompe, subís.

## 5. DevOps

### 5.1 Shift-left

Shift-left es mover los chequeos lo más cerca posible de donde escribís el código. Un bug que aparece en prod cuesta más que el que aparece al commitear, y bastante más que el que te marca el editor.

En este repo los chequeos están en este orden:

1. `npm run typecheck` y los tests, mientras escribís.
2. El hook de pre-commit, que corre typecheck, tests y regenera el spec. Si algo falla, el commit no se crea.
3. El CI en cada push, con los mismos comandos.
4. Staging y prod, con el E2E y las alertas.

Cómo funciona el hook: git ejecuta `.githooks/pre-commit` antes de crear el commit y aborta si el script sale con error. Que use esa carpeta y no `.git/hooks` lo decide `git config core.hooksPath .githooks`, que corre `npm run hooks`: lo hacés una vez al clonar. El hook se lo puede saltear cualquiera con `git commit --no-verify`, así que el CI corre lo mismo.

Dos ejemplos concretos de acá: el mapeo de `code` a `couponCode` tiene su test de integración, así que si lo rompés falla en tu máquina y no en el checkout de un usuario. Y si cambiás un schema de zod y no regenerás el spec, el hook te frena el commit.

### 5.2 CI/CD

GitHub Actions si el repo está en GitHub, Azure DevOps si ya estás en Azure. Los dos hacen lo mismo: corren pasos en un runner cuando pusheás.

Un pipeline sano para este proyecto quedaría así:

1. Instalar dependencias, correr lint y `tsc --noEmit`. Son segundos y frenan los errores más tontos antes de gastar minutos de runner, que al final te salen guita en compute del CI/CD.
2. Unitarios. Si este paso tarda más de un minuto, algo está mal.
3. Integración, generalmente con SQLite en memoria (por eso es importante tener todo con ports/adapters, para poder mockearlo con lo que vos quieras) o en apps más maduras podés levantar un MySQL o lo que sea en un docker container efímero (que muere cuando termina de correrse el proceso).
4. Build de la imagen de Docker y push al registry (ACR o GHCR), con el `docs/openapi.json` regenerado por `npm run build`. Lo que se deploya es esa imagen exacta, la misma que después pasa a prod.
5. Deploy a staging automático en cada push a `main`.
6. E2E contra staging, con el ambiente ya levantado.
7. Deploy a prod automatizado con una aprobación manual (apretar un botón).

Lo que corre en los pasos 2 y 3 tiene que ser el mismo comando que corrés local, `npm test`, no un test distinto para CI. Si el pipeline corre algo que en tu máquina no podés correr, cuando falla no lo podés reproducir. En App Service, deployar es cambiar el tag de la imagen que corre el sitio, y la managed identity del sitio es la que tiene permiso de pull sobre el ACR: por eso vale la pena dockerizar aunque App Service acepte código suelto, la imagen es la misma en tu máquina, en staging y en prod. Todo el ciclo, incluyendo Docker y el deploy, lo tengo en [Clase en Vivo: De Local a Prod](https://www.youtube.com/watch?v=mAbivpLaLdY).

### 5.3 Secret management

Para local: user secrets de Visual Studio (`dotnet user-secrets`), que guarda el archivo fuera de la carpeta del proyecto, o un `.env` que esté en el `.gitignore`. Lo que nunca: una connection string con password en el `appsettings.json` commiteado. Aunque el repo sea privado, el secreto ya quedó en el historial de git y sacarlo de ahí es un garrón.

Para staging y prod: Azure Key Vault. La app se autentica con managed identity (la identidad del App Service o del container), no con otro secreto para leer los secretos. Si no, volvés al mismo problema, sólo que un nivel más arriba: dónde guardás la credencial que abre el vault. En App Service eso se configura con referencias `@Microsoft.KeyVault(...)` en la configuración de la app; en un container, con el SDK de Key Vault o variables inyectadas al arrancar.

IMPORTANTE: cuando creamos una imagen de Docker hay que fijarse que no le hayan quedado secretos guardados como parte de las instrucciones de build, y que en el CI/CD pipeline tampoco queden expuestos en los logs.

## 6. Infraestructura

### 6.1 Docker

La imagen se arma en cuatro stages: uno instala todas las dependencias, otro empaqueta con esbuild, otro instala sólo las de producción y el último copia el bundle y esas dependencias a una imagen `node:26-alpine`. La imagen final corre como usuario `node`, no lleva devDependencies ni código fuente, y tiene un healthcheck contra `/openapi.json`.

```bash
docker build -t checkout-api .
docker run -p 3000:3000 checkout-api
```

El `.dockerignore` deja afuera `node_modules`, `.git` y `dist`, así el contexto de build es chico y no se copian cosas que después no se usan.

### 6.2 Infraestructura como código con Pulumi

Crear el App Service, el registry, el Key Vault y los permisos a mano en el portal no se puede revisar ni reproducir: a los tres meses nadie sabe por qué ese firewall está abierto. Con IaC la infraestructura vive en el repo, se revisa en un PR y se aplica igual en cada ambiente.

En `infrastructure/pulumi/` hay un ejemplo con Azure: resource group, ACR, App Service con la imagen, Key Vault y el rol para que la managed identity lea los secretos. No está conectado al pipeline ni hace falta que corra; es para ver la forma. Pulumi usa TypeScript, el mismo lenguaje del repo, y guarda el estado de lo que creó, así que `pulumi up` te muestra el diff antes de tocar nada.

## 7. Observabilidad y SRE

### 7.1 SLI, SLO y error budget

SRE es operar el sistema con objetivos medibles en vez de "parece que anda".

- **SLI**: lo que medís. Disponibilidad (requests exitosos sobre el total), latencia (p95 de `duration_ms`), tasa de errores.
- **SLO**: el objetivo. Por ejemplo, 99.9% de las requests del checkout responden en menos de 500ms en 30 días.
- **Error budget**: 100% menos el SLO. Con 99.9% tenés unos 43 minutos por mes para romper; si lo gastás, frenás features y arreglás confiabilidad.

Las alertas van por burn rate del budget (estás gastando el mes en una hora) y no por cada error suelto, que genera ruido. En este repo el wide event ya tiene `status_code` y `duration_ms`, que son los dos SLIs más comunes.

### 7.2 Logs, métricas y trazas

Los tests te dicen que el código hace lo que pensaste. No te dicen nada de lo que pasa en prod con datos y gente reales. Para eso están las tres patas:

- **Logs**: estructurados en JSON, con un `requestId` o `correlationId` que viaje desde el controller hasta el repo, así podés reconstruir una request entera. Un `console.log("error")` no sirve.
- **Métricas**: latencia (p95, no promedio), tasa de errores, cantidad de requests, CPU y memoria. En Azure eso sale de Application Insights; si armás tu propio stack, Prometheus + Grafana.
- **Trazas**: cuánto tardó cada salto (controller -> caso de uso -> MySQL). Son las que te dicen qué subió la latencia cuando subió.

Sobre logs, [Logging Sucks](https://loggingsucks.com/) explica bien el concepto de *wide event*: una sola línea por request con todo el contexto (usuario, carrito, pago, error) adentro, en vez de veinte `console.log` sueltos que después no podés cruzar.

Acá está implementado con eso. `WideEvent.Middleware.ts` arranca el evento al entrar, el controller le agrega la orden y el cupón, `InstrumentedMySQL.Client.ts` suma cuántas queries fueron y cuánto tardaron, y cuando la respuesta termina se escribe una línea en `logs/observability.ndjson`. El `x-request-id` va en la respuesta, así que buscas ese id y tenés la transacción entera.

Y las alertas, que avisan cuando alguno de esos números se sale de rango: que suene el teléfono si la tasa de errores del checkout pasa el 5% durante cinco minutos.

La observabilidad va con el ciclo de DevOps: si no instrumentaste desde el principio, en prod no vas a tener qué mirar. Y el pipeline no te cubre: un deploy verde con la app devolviendo 500 también es posible, por eso existen el health check y el E2E post-deploy. El ciclo completo y la parte de DevOps la di en [Clase especial de SDLC & DevOps](https://www.youtube.com/watch?v=kk2AWpKYoT8).

## 8. Seguridad

### 8.1 OWASP Top 10

[OWASP Top 10](https://owasp.org/www-project-top-ten/) es la lista de las categorías de vulnerabilidad más comunes en aplicaciones web: control de acceso roto, inyección, autenticación mal hecha, configuración insegura, dependencias desactualizadas, y así. No es una checklist que se aprueba una vez, es lo que se revisa en cada feature.

Lo que ya está cubierto acá: validación del body con zod en el borde (no confiar en el input), secretos fuera del repo y fuera del build, y dependencias con lockfile. Lo que falta para un proyecto real: autorización por recurso (que `GET /orders/o-1` no te deje ver la orden de otro), rate limiting, headers de seguridad y `npm audit` en el pipeline.
