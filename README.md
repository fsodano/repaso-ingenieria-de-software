# Clean architecture: ejemplo en TypeScript

El código de esta nota vive en `src/`. Los tests se corren con `npm install && npm test`.

Santiago, cómo vas?

Te paso: [SOLID principles around you](https://trekhleb.medium.com/solid-principles-around-you-6db2f0e12139) - repasito de SOLID que a mí siempre me sirvió para reforzar el contenido.

[The Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html) - de Clean Architecture un par de cosas para decirte:

## 1. Entidades

Las entidades que son lo que va en el medio, van con unit tests. Acá nada va mockeado, lo que vos testeás (el SUT o Subject Under Test) se puede instanciar sin dependencias, o sea `new ObjetoDelDominio()` y le podés pasar los valores que quieras y lo podés testear sin tener que mockear nada porque son POCOs (Plain Old C# Objects), este es el único lugar donde por lo general ponés unit tests. Los objetos de esta capa mantienen su propio estado y ofrecen métodos para cambiarse. Si los objetos no tienen comportamiento (sólo datos) entonces son una bolsa de datos/es un [dominio anémico](https://martinfowler.com/bliki/AnemicDomainModel.html).

## 2. Use Cases

(pendiente)
