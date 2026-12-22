<img src="public/favicon.svg" width="72" height="72" alt="">

# Finiquito

**¿Te conviene lo que te ofrecen al salir?** Escribes tus datos y lo que te ofrece la empresa. Finiquito lo compara con lo que marca la Ley Federal del Trabajo y con lo que podrías reclamar si demandas, concepto por concepto y con su artículo. También te dice hasta qué día puedes reclamar.

Todo pasa en tu navegador: tus datos no salen de tu equipo.

**Pruébalo:** https://christianivandev.github.io/finiquito/

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/principal-oscuro.png">
  <img alt="Finiquito con un despido después de casi ocho años: la ley marca 142,026 pesos, la empresa ofrece 60,000 y una demanda de 18 meses podría llegar a 404,378, con barras que comparan los tres" src="docs/principal-claro.png">
</picture>

## Qué hace

- **Calcula lo que marca la ley:**
  - **lo ya ganado:** sueldo pendiente, aguinaldo, vacaciones y prima vacacional, que te deben aunque renuncies;
  - **lo de la separación:**
    - prima de antigüedad, con el tope de dos salarios mínimos;
    - 3 meses de indemnización;
    - la indemnización del art. 50 cuando la empresa no te reinstala, con su regla para contratos por tiempo determinado.
- **Compara la oferta**, como una sola cantidad o concepto por concepto. Te dice:
  - si la oferta no cubre ni lo ya ganado;
  - qué parte de la indemnización cubre;
  - cuánto falta para llegar a lo que marca la ley.

  En el modo por concepto señala cada concepto ya ganado que viene incompleto, aunque el total alcance.
- **Estima el ISR** de lo que marca la ley y de la oferta, con las exenciones de aguinaldo, prima vacacional y separación.
- **Si demandas por despido injustificado:**
  - salarios vencidos hasta por 12 meses;
  - pasado ese tiempo, 2 % mensual sobre 15 meses de salario;
  - lo que quedaría si quien te representa cobra un porcentaje.
- **Tu plazo para reclamar:** dos meses desde el día siguiente al despido. Si el último día cae en sábado, domingo o día de descanso obligatorio, te dice cuándo se recorre.
- **Antes de firmar:** lo que debe tener un convenio para valer, y la liga a la Procuraduría Federal de la Defensa del Trabajo, que asesora gratis.
- Se puede imprimir para llevarlo a la cita.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/detalle-oscuro.png">
  <img alt="Tabla de conceptos con su cuenta y artículo, el cálculo de salarios vencidos e intereses de una demanda y el plazo para reclamar, que vence el 15 de febrero de 2027" src="docs/detalle-claro.png">
</picture>

## Qué no hace

- No sabe lo que diga tu contrato individual o colectivo. Si te dan más días de aguinaldo o de prima, escríbelos; otras prestaciones no se suman.
- No calcula sueldos variables, comisiones ni horas extra: usa un sueldo mensual fijo.
- No predice el resultado de un juicio. Lo que podrías reclamar depende de las pruebas, de la conciliación y de cuánto tarde.
- No calcula el ISR de lo que se cobre en un juicio.
- No conoce los días inhábiles de cada Centro de Conciliación ni los días de elecciones.

## Descargo de responsabilidad

Al abrir Finiquito por primera vez hay que aceptar un descargo:

- es una estimación con la Ley Federal del Trabajo y las tablas de ISR de 2026;
- lo que podrías reclamar en un juicio no es lo que vas a recibir.

Confirma siempre con un abogado laboral o con la Procuraduría Federal de la Defensa del Trabajo.

## Fuentes

Los artículos y las decisiones de interpretación están en [FUENTES.md](FUENTES.md).

## Desarrollo

```sh
npm install
npm run dev        # http://localhost:5173
npm test
npm run build
npm run capturas   # con el servidor de desarrollo abierto
```

React, TypeScript y Vite. El cálculo de la liquidación y del ISR viene de [Quincena](https://github.com/ChristianIvanDev/quincena).

## Licencia

MIT
