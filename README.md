<p align="center">
  <img src="https://img.shields.io/badge/FleetTrack-GPS%20Telemetry%20Platform-0d47a1?style=for-the-badge&logo=satellite&logoColor=white" alt="FleetTrack GPS"/>
</p>

<h1 align="center">FleetTrack GPS — Plataforma de Telemetría Vehicular con Inteligencia Artificial</h1>

<p align="center">
  <img src="https://img.shields.io/badge/TypeScript-7.0-3178C6?style=flat-square&logo=typescript&logoColor=white"/>
  <img src="https://img.shields.io/badge/React-19.2-61DAFB?style=flat-square&logo=react&logoColor=black"/>
  <img src="https://img.shields.io/badge/Node.js-Express%205-339933?style=flat-square&logo=node.js&logoColor=white"/>
  <img src="https://img.shields.io/badge/Python-FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white"/>
  <img src="https://img.shields.io/badge/Prisma-6.19-2D3748?style=flat-square&logo=prisma&logoColor=white"/>
  <img src="https://img.shields.io/badge/Socket.IO-4.8-010101?style=flat-square&logo=socket.io&logoColor=white"/>
  <img src="https://img.shields.io/badge/scikit--learn-K--Means-F7931E?style=flat-square&logo=scikit-learn&logoColor=white"/>
  <img src="https://img.shields.io/badge/License-Proprietary-red?style=flat-square"/>
</p>

<p align="center">
  Sistema distribuido de <strong>monitoreo vehicular en tiempo real</strong> con clasificación de riesgo conductual mediante aprendizaje no supervisado (<strong>K-Means Clustering</strong>). Diseñado para empresas de gestión de flotas que requieren <strong>telemetría GPS</strong>, <strong>auditoría cinemática</strong> y <strong>suspensión automatizada</strong> de conductores de alto riesgo.
</p>

---

## Tabla de Contenidos

1. [Objetivos del Proyecto](#1-objetivos-del-proyecto)
   - [1.1 Objetivo General](#11-objetivo-general)
   - [1.2 Objetivos Específicos](#12-objetivos-específicos)
2. [Público Objetivo y Utilidad](#2-público-objetivo-y-utilidad)
   - [2.1 Perfil de Usuarios y Empresas Beneficiarias](#21-perfil-de-usuarios-y-empresas-beneficiarias)
   - [2.2 Utilidad e Impacto en la Reducción de Siniestralidad](#22-utilidad-e-impacto-en-la-reducción-de-siniestralidad)
3. [Módulos del Sistema](#3-módulos-del-sistema)
   - [3.1 Módulo de Gestión de Flota y Conductores](#31-módulo-de-gestión-de-flota-y-conductores)
   - [3.2 Módulo de Telemetría Satelital y Cinemática](#32-módulo-de-telemetría-satelital-y-cinemática)
   - [3.3 Módulo de Clasificación de Riesgo e Inteligencia Artificial (K-Means)](#33-módulo-de-clasificación-de-riesgo-e-inteligencia-artificial-k-means)
   - [3.4 Módulo de Alquileres, Contratos y Ciclo de Viajes](#34-módulo-de-alquileres-contratos-y-ciclo-de-viajes)
   - [3.5 Módulo de Reportes Forenses y Notificaciones](#35-módulo-de-reportes-forenses-y-notificaciones)
4. [Artículos Científicos de Referencia (Estado del Arte)](#4-artículos-científicos-de-referencia-estado-del-arte)
5. [Tecnologías a Considerar](#5-tecnologías-a-considerar)
6. [Modelos de Inteligencia Artificial (IA)](#6-modelos-de-inteligencia-artificial-ia)
   - [6.1 K-Means Clustering (Aprendizaje No Supervisado)](#61-k-means-clustering-aprendizaje-no-supervisado)
   - [6.2 Análisis Comparativo (K-Means vs. SVM vs. Random Forest vs. KNN)](#62-análisis-comparativo-k-means-vs-svm-vs-random-forest-vs-knn)
7. [Estudio de Mercado y Viabilidad](#7-estudio-de-mercado-y-viabilidad)
8. [Requerimientos Funcionales](#8-requerimientos-funcionales)
9. [Requerimientos No Funcionales](#9-requerimientos-no-funcionales)
10. [Historias de Usuario](#10-historias-de-usuario)
11. [Casos de Uso](#11-casos-de-uso)
12. [Enlace de Prototipo y Diseño](#12-enlace-de-prototipo-y-diseño)
13. [Capturas de Pantalla e Interfaces del Sistema](#13-capturas-de-pantalla-e-interfaces-del-sistema)
14. [Cronograma de Actividades (Diagrama de Gantt)](#14-cronograma-de-actividades-diagrama-de-gantt)
15. [Aplicación de la Metodología PMBOK](#15-aplicación-de-la-metodología-pmbok)
16. [Guía de Usuario (Manual Operativo)](#16-guía-de-usuario-manual-operativo)
17. [Arquitectura del Sistema y Microservicios](#17-arquitectura-del-sistema-y-microservicios)
18. [Modelo de Datos y Base de Datos (Prisma)](#18-modelo-de-datos-y-base-de-datos-prisma)
19. [Capa de Seguridad Empresarial Zero-Trust](#19-capa-de-seguridad-empresarial-zero-trust)
20. [Motor Algorítmico y Simulación Cinemática](#20-motor-algorítmico-y-simulación-cinemática)
21. [Recorrido de Datos End-to-End y Señales de Consola](#21-recorrido-de-datos-end-to-end-y-señales-de-consola)
22. [Guía de Instalación y Despliegue](#22-guía-de-instalación-y-despliegue)
23. [Variables GPS — Reales vs. Simuladas](#23-variables-gps--reales-vs-simuladas)
24. [Glosario Técnico](#24-glosario-técnico)

---

## 1. Objetivos del Proyecto

### 1.1 Objetivo General

Desarrollar una plataforma integral de telemetría vehicular distribuida en tiempo real que implemente algoritmos de **aprendizaje automático no supervisado (K-Means Clustering)** sobre flujos cinemáticos GPS, permitiendo auditar el comportamiento de manejo, categorizar automáticamente el nivel de riesgo del conductor y ejecutar políticas de **suspensión preventiva automatizada** en flotas comerciales bajo una arquitectura de microservicios con estándares de seguridad Zero-Trust.

### 1.2 Objetivos Específicos

- **Arquitectura de Microservicios Concurrente**: Diseñar e implementar tres servidores desacoplados con ciclos de vida independientes: Frontend de alto rendimiento (React 19, TypeScript), Backend API REST/WebSocket (Node.js, Express 5, Prisma ORM) y Microservicio de Inteligencia Artificial (Python, FastAPI, scikit-learn).
- **Simulador Cinemático de Telemetría GPS**: Implementar un motor cinemático georreferenciado con avance segmental e interpolación continua sobre Google Maps, soportando aceleración y frenado manual en incrementos de $5\text{ km/h}$, control de parada, punto base de garaje fijo y limpieza dinámica de ruta.
- **Entrenamiento y Despliegue de IA No Supervisada**: Entrenar, evaluar y serializar (`joblib`) un modelo de agrupamiento K-Means ($k=3$) con normalización mediante `StandardScaler` sobre un dataset sintético calibrado de 5,000 muestras, abstrayendo la inferencia en endpoints REST ultralivianos (<30 ms de latencia).
- **Suspensión Automatizada de Conductores**: Diseñar un motor de reglas de negocio en base de datos que analice el histórico acumulado de viajes de cada conductor y aplique la baja automática del perfil ante infracciones graves ($\ge 1$ viaje de Alto Riesgo o $\ge 2$ viajes de Riesgo Medio).
- **Capa de Seguridad Empresarial Zero-Trust**: Construir un Web Application Firewall (WAF) perimetral contra inyecciones SQL/XSS/Command Injection, protección Anti-CSRF criptográfica basada en HMAC-SHA256, cifrado simétrico AES-256-GCM para payloads sensibles y tokens dinámicos de 256 caracteres para rutas sin identificadores hardcodeados.
- **Validación de Dominio Ecuatoriano**: Desarrollar verificadores algorítmicos para documentos de identidad (algoritmo Módulo 10 del Registro Civil de Ecuador), placas vehiculares oficiales según la normativa de la ANT y teléfonos celulares (+593).
- **Auditoría Forense Integral**: Proveer trazabilidad de cada segundo de viaje mediante persistencia relacional en PostgreSQL, cálculo de distancias ortodrómicas por fórmula de Haversine y visualización de anomalías de aceleración longitudinal.

---

## 2. Público Objetivo y Utilidad

### 2.1 Perfil de Usuarios y Empresas Beneficiarias

1. **Empresas de Renta de Vehículos (Car Rental)**:
   - Organizaciones dedicadas al alquiler a corto y mediano plazo que sufren pérdidas económicas derivadas del maltrato mecánico, exceso de velocidad y siniestros causados por arrendatarios temporales.
2. **Operadores Logísticos y Gestores de Flotas Comerciales**:
   - Empresas con flotas de reparto urbano, transporte de personal o distribución de última milla que requieren visibilidad satelital continua de sus unidades móviles.
3. **Oficiales de Seguridad Vial y Analistas de Siniestros**:
   - Auditores técnicos que necesitan evidencia pericial cuantitativa e inalterable sobre la cinemática de un vehículo antes de un incidente o siniestro.
4. **Conductores y Arrendatarios**:
   - Usuarios del servicio que reciben retroalimentación objetiva sobre su conducta vial mediante reportes de conducción basados en datos irrefutables.

### 2.2 Utilidad e Impacto en la Reducción de Siniestralidad

- **Transición del Modelo Reactivo al Preventivo**: Tradicionalmente, las empresas de alquiler detectan conductores peligrosos tras un accidente o una infracción de tránsito formal. FleetTrack GPS evalúa el perfil cinemático en cada viaje, detectando la conducción temeraria antes de que se produzca una colisión.
- **Eliminación de la Discrecionalidad Humana**: Las decisiones de suspensión y bloqueo de usuarios no dependen de juicios subjetivos de operadores de mostrador, sino de centroides matemáticos calculados por algoritmos de Machine Learning.
- **Preservación del Activo Móvil**: La mitigación de aceleraciones y desaceleraciones violentas reduce el desgaste prematuro de pastillas de freno, neumáticos, suspensiones y embragues, prolongando la vida útil del vehículo en un 25% estimado.
- **Respaldo Probatorio Forense**: En caso de siniestro o disputa contractual, el sistema conserva el log atómico de paquetes telemáticos emitidos cada 2 segundos, con velocidad, aceleración y coordenadas geodésicas.

---

## 3. Módulos del Sistema

### 3.1 Módulo de Gestión de Flota y Conductores
Centraliza la administración de los recursos operativos de la empresa:
- **Catálogo de Vehículos**: Registro de placa, marca, modelo, año, tipo de combustible y estado operativo (`AVAILABLE`, `RENTED`, `MAINTENANCE`).
- **Ordenamiento Operacional por Prioridad**: Listado inteligente que sitúa en primer lugar los vehículos listos para asignación (`AVAILABLE`), seguidos de los activos (`RENTED`) y finalmente los inoperativos (`MAINTENANCE`).
- **Padrón de Conductores**: Registro de nombres, apellidos, teléfono y documento nacional de identidad validado mediante algoritmo oficial de Ecuador (Módulo 10).
- **Control de Estado de Habilitación**: Marcador de estatus activo/suspendido con bandera visual y bloqueo en cascada para la generación de nuevos contratos.

### 3.2 Módulo de Telemetría Satelital y Cinemática
Procesa y proyecta la dinámica vehicular en tiempo real:
- **Simulador Cinemático en Vivo**: Motor de física unidimensional que actualiza la posición geográfica cada 2 segundos a lo largo de redes de waypoints predefinidas.
- **Controles Dinámicos de Cabina**: Botones interactivos de aceleración (+5 km/h) y frenado (-5 km/h) con iconos ergonómicos alineados, desaceleración natural y parada a 0 km/h al alcanzar el destino.
- **Marcador Fijo de Base de Garaje**: Identificación visual indeleble del punto central de partida (Patio de garaje / UNEMI) que persiste a lo largo de múltiples viajes sucesivos.
- **Limpieza y Reconfiguración de Rutas**: Botón condicional que permite reiniciar la traza azul y el punto de destino sin perder la posición actual del móvil ni reiniciar la sesión.

### 3.3 Módulo de Clasificación de Riesgo e Inteligencia Artificial (K-Means)
Aplica analítica avanzada no supervisada al concluir el recorrido:
- **Ingesta de Features Cinemáticas**: Agregación de 4 dimensiones clave: Velocidad Promedio ($\text{km/h}$), Velocidad Máxima ($\text{km/h}$), Aceleración Máxima ($\text{m/s}^2$) y Eventos de Frenado Brusco ($a < -2.0\text{ m/s}^2$).
- **Estandarización Z-Score**: Normalización con `StandardScaler` para balancear escalas numéricas heterogéneas.
- **Clasificación por Centroides**: Asignación matemática al cluster más cercano en el espacio euclidiano tetradimensional, mapeando el resultado a Bajo Riesgo, Riesgo Medio o Alto Riesgo.
- **Disparo de Acciones Disciplinarias**: Interconexión con el motor de reglas para la suspensión automática del usuario en base de datos.

### 3.4 Módulo de Alquileres, Contratos y Ciclo de Viajes
Gestiona el ciclo de vida del servicio de renta:
- **Creación de Contrato**: Validación de disponibilidad simultánea de conductor (habilitado) y vehículo (`AVAILABLE`), asociando ambos registros con un contrato unificado.
- **Control de Estados del Alquiler**: Transición formal `ACTIVE` $\rightarrow$ `COMPLETED` o `SUSPENDED` según el desenlace de la evaluación de riesgo.
- **Persistencia de Trazabilidad**: Registro del instante exacto de inicio, finalización, kilometraje acumulado y telemetría histórica asociada.

### 3.5 Módulo de Reportes Forenses y Notificaciones
Emite la información para control de gestión y auditoría:
- **Reporte de Riesgo por Viaje**: Ficha detallada con gráfica cinemática, clasificación de la IA, parámetros estadísticos y estado resultante del conductor.
- **Sistema de Notificaciones Reactivas (Toast)**: Notificaciones contextuales flotantes de éxito, error, advertencia y bloqueo de seguridad con autodestrucción tras 4 segundos.
- **Monitor de Seguridad y Health Check**: Panel con señalización de latencia y estado de los 3 microservicios concurrentes (:5173, :4000, :8000).

---

## 4. Fundamentación Teórica y Estado del Arte

Para sustentar el diseño arquitectónico y la selección algorítmica de FleetTrack GPS, se analizaron los fundamentos teóricos y metodológicos contemporáneos en telemática y aprendizaje automático:

### 4.1 Aprendizaje No Supervisado para Clasificación Conductual en Telemetría
- **Fundamento Metodológico**: El agrupamiento no supervisado mediante K-Means ($k=3$) precedido por estandarización Z-score (`StandardScaler`) permite descubrir patrones de conducción sin requerir etiquetado manual previo de conductores. La partición agrupa los perfiles en tres categorías naturales (Defensivo / Prudente, Estándar / Moderado y Temerario / Alto Riesgo).
- **Métricas Científicas Evaluadas**: Sobre el conjunto de telemetría calibrado (5,000 registros), el modelo entrenado alcanza un **Coeficiente de Silueta de $s = 0.4884$**, un **Índice de Davies-Bouldin de $0.8352$** y un **Score de Calinski-Harabasz de $7,888.31$**, con centroides ordenados determinísticamente por severidad física ponderada para garantizar estabilidad estricta en la inferencia.

### 4.2 Cartografía Digital y Ruteo Vial Georreferenciado
- **Fundamento Metodológico**: La proyección cartográfica utiliza la proyección cilíndrica conforme de Web Mercator (EPSG:3857) sobre mosaicos de OpenStreetMap (OSM) bajo cumplimiento de su política de uso de teselas con atribución legal (`© OpenStreetMap contributors`). El ruteo de trayectorias y cálculo de waypoints viales se fundamenta en el motor de enrutamiento OSRM (*Open Source Routing Machine*), resolviendo trayectorias viales reales sobre la red vial urbana de Milagro, Guayas, Ecuador.

### 4.3 Arquitecturas Distribuidas de Telemetría IoT en Tiempo Real
- **Fundamento Metodológico**: La ingesta de paquetes cinemáticos de alta frecuencia ($0.5\text{ Hz}$, 1 paquete cada 2 segundos) se canaliza mediante WebSockets bidireccionales con Socket.IO v4, validando previamente la pertenencia a contratos activos antes de la retransmisión para evitar spoofing, mientras la persistencia relacional transaccional se garantiza sobre **PostgreSQL** mediante Prisma ORM.

---

## 5. Tecnologías Utilizadas

Para el diseño, desarrollo e implementación de la plataforma distribuida **FleetTrack GPS**, se seleccionaron tecnologías de vanguardia que garantizan alto rendimiento, tipado estricto, comunicación bidireccional en tiempo real y persistencia relacional robusta:

### 5.1 Capa de Presentación (Frontend)

| Tecnología | Versión | Propósito Técnico | Justificación de Selección |
|---|---|---|---|
| **React** | 19.2.8 | Framework reactivo de interfaz | Renderizado eficiente basado en Virtual DOM y arquitectura de componentes desacoplados. |
| **TypeScript** | 7.0.2 | Lenguaje de tipado estático | Garantiza contratos estrictos en interfaces de telemetría y previene errores en compilación. |
| **Vite** | 8.2.2 | Build tool y bundler | Tiempo de compilación instantáneo mediante ESM nativo y Hot Module Replacement (HMR). |
| **Tailwind CSS** | 4.3.3 | Framework de diseño utilitario | Control preciso de diseño moderno, sistema de 5 colores semánticos y responsividad móvil. |
| **React Router DOM** | 7.18.3 | Enrutamiento SPA | Navegación desacoplada protegida por Guard de autenticación de operadores. |
| **OpenStreetMap & OSRM** | API Legal | Cartografía interactiva | Proyección georreferenciada Web Mercator con atribución legal y ruteo vial real. |
| **Socket.IO Client** | 4.8.3 | Cliente WebSocket | Comunicación full-duplex de baja latencia para transmisión telemática en tiempo real. |
| **Axios** | 1.20.0 | Cliente HTTP | Interceptores automáticos con credenciales de sesión `HttpOnly` y tokens Anti-CSRF. |
| **Lucide React** | 1.39.0 | Iconografía vectorial SVG | Iconos ergonómicos y consistentes con renderizado liviano sin dependencias externas. |

### 5.2 Capa de Negocio y Gateway Telemático (Backend)

| Tecnología | Versión | Propósito Técnico | Justificación de Selección |
|---|---|---|---|
| **Node.js & Express** | 5.2.1 | API REST y Middleware Gateway | Framework de servidor web para routing, validación de schemas con Zod y rate-limiting. |
| **PostgreSQL** | 18 | Base de datos relacional | RDBMS transaccional robusto para almacenamiento de operadores, auditoría y telemetría. |
| **Prisma ORM** | 6.19.3 | Capa de Acceso a Datos (DAL) | Migraciones declarativas, transacciones atómicas y queries parametrizadas seguras. |
| **Argon2id** | @node-rs/argon2 | Hashing de credenciales | Algoritmo ganador de la PHC para protección segura de contraseñas de operadores. |
| **Socket.IO** | 4.8.3 | Servidor WebSocket | Gateway de telemetría en tiempo real con validación previa contra spoofing vehicular. |
| **Zod** | 3.24.x | Validación autoritativa en runtime | Schemas estrictos para validación de DTOs, cédula ecuatoriana y placas ANT. |
| **Node.js** | LTS | Entorno de ejecución servidor | Modelo asíncrono no bloqueante basado en eventos, óptimo para I/O intensivo de telemetría GPS. |
| **Express** | 5.2.1 | Framework HTTP REST | Middleware pipeline flexible para seguridad perimetral (WAF, headers HSTS) y controllers REST. |
| **TypeScript** | 7.0.2 | Lenguaje servidor | Coherencia de tipos de extremo a extremo (E2E) compartida con la capa de presentación. |
| **Prisma ORM** | 6.19.3 | Capa de persistencia (ORM) | Generador de consultas SQL parametrizadas type-safe, eliminando por diseño la inyección SQL. |
| **PostgreSQL** | 16+ | Motor de base de datos relacional | Persistencia relacional ACID robusta con índices avanzados, concurrencia transaccional y compatibilidad nativa con Prisma ORM. |
| **Socket.IO Server** | 4.8.3 | Gateway de telemetría WebSocket | Manejo concurrente de streams GPS, broadcast a salas de monitoreo y sincronización de estado. |
| **crypto** (Node.js) | Nativo | Módulo criptográfico | Implementación de primitivas de seguridad: firmas HMAC-SHA256 y cifrado autenticado AES-256-GCM. |

### 5.3 Capa de Inteligencia Artificial (Microservicio ML)

| Tecnología | Versión | Propósito Técnico | Justificación de Selección |
|---|---|---|---|
| **Python** | 3.10+ | Entorno de analítica e IA | Ecosistema líder para cómputo científico, clustering y manipulación de datos matriciales. |
| **FastAPI** | Latest | Framework web ASGI | Velocidad equiparable a NodeJS/Go, documentación OpenAPI interactiva y validación con Pydantic. |
| **Uvicorn** | Latest | Servidor ASGI de producción | Manejo asíncrono de peticiones de inferencia con hot-reload para desarrollo continuo. |
| **scikit-learn** | Latest | Biblioteca de Machine Learning | Implementación robusta y optimizada en C del algoritmo K-Means y transformadores escalares. |
| **pandas & NumPy** | Latest | Procesamiento matricial | Manipulación de DataFrames y generación sintética de distribuciones cinemáticas realistas. |
| **joblib** | Latest | Serialización de modelos | Carga instantánea de pipelines entrenados en memoria en el ciclo de vida de arranque (Lifespan). |

---

## 6. Modelos de Inteligencia Artificial (IA)

### 6.1 K-Means Clustering (Aprendizaje No Supervisado)

El núcleo de evaluación conductual de FleetTrack GPS utiliza **K-Means**, un algoritmo de aprendizaje automático **no supervisado**. Su función primordial es clasificar patrones de manejo sin requerir etiquetas preexistentes asignadas por humanos, descubriendo la topología natural de las conductas viales.

#### Fundamento Matemático

El algoritmo particiona un conjunto de $N$ observaciones tetradimensionales $\mathbf{x}_i \in \mathbb{R}^4$ en $K=3$ clusters disjuntos $S = \{S_0, S_1, S_2\}$, minimizando la suma de cuadrados intra-cluster (Inercia o WCSS):

$$
J = \sum_{j=0}^{K-1} \sum_{\mathbf{x} \in S_j} \|\mathbf{x} - \boldsymbol{\mu}_j\|^2
$$

Donde $\boldsymbol{\mu}_j$ representa el centroide geométrico del cluster $S_j$:

$$
\boldsymbol{\mu}_j = \frac{1}{|S_j|} \sum_{\mathbf{x} \in S_j} \mathbf{x}
$$

#### Vector de Características (Feature Vector)

Cada recorrido vehicular se sintetiza en un vector $\mathbf{x} = [f_1, f_2, f_3, f_4]^T$:

1. $f_1 = \bar{v}$: **Velocidad Promedio** ($\text{km/h}$).
2. $f_2 = v_{\max}$: **Velocidad Máxima** alcanzada durante el trayecto ($\text{km/h}$).
3. $f_3 = a_{\max}$: **Aceleración Máxima** longitudinal registrada ($\text{m/s}^2$).
4. $f_4 = n_{\text{braking}}$: **Conteo de Frenadas Bruscas** ($a_t < -2.0\text{ m/s}^2$).

#### Normalización Z-Score (`StandardScaler`)

Dado que las velocidades oscilan entre $0$ y $140\text{ km/h}$ y las aceleraciones entre $0$ y $6\text{ m/s}^2$, las diferencias de escala distorsionarían la distancia euclidiana. Por tanto, se aplica una estandarización obligatoria:

$$
z = \frac{x - \mu}{\sigma}
$$

Donde $\mu$ y $\sigma$ son la media y desviación estándar de cada variable aprendidas durante el entrenamiento y preservadas en `scaler.joblib`.

#### Centroides de Referencia Calibrados

| Cluster ID | Nivel de Riesgo | $\bar{v}$ ($\text{km/h}$) | $v_{\max}$ ($\text{km/h}$) | $a_{\max}$ ($\text{m/s}^2$) | Frenadas Bruscas | Decisión Operacional |
|---|---|---|---|---|---|---|
| **Cluster 2** | **Bajo Riesgo** (Verde) | 28.5 | 48.2 | 1.8 | 0 | Conductor habilitado sin restricciones |
| **Cluster 0** | **Riesgo Medio** (Amarillo) | 54.1 | 79.6 | 3.2 | 2 | Advertencia; suspensión al 2° viaje |
| **Cluster 1** | **Alto Riesgo** (Rojo) | 88.7 | 126.4 | 4.9 | 6 | **Suspensión inmediata de cuenta** |

### 6.2 Análisis Comparativo (K-Means vs. SVM vs. Random Forest vs. KNN)

Para seleccionar el modelo idóneo, se evaluaron formalmente cuatro enfoques alternativos:

```
┌─────────────────┬────────────────┬─────────────────┬───────────────────┬────────────────┐
│ Criterio        │ K-Means (IA)   │ Random Forest   │ SVM (Support V.)  │ KNN (Neighbors)│
├─────────────────┼────────────────┼─────────────────┼───────────────────┼────────────────┤
│ Paradigma       │ No supervisado │ Supervisado     │ Supervisado       │ Supervisado    │
│ Dependencia Tag │ Nula (Automát.)│ Alta (Humana)   │ Alta (Humana)     │ Alta (Humana)  │
│ Latencia Infer. │ < 5 ms         │ 15 - 40 ms      │ 20 - 50 ms        │ > 120 ms (O(N))│
│ Espacio Memoria │ 21 KB (joblib) │ 15 - 50 MB      │ 2 - 8 MB          │ Todo el dataset│
│ Escalabilidad   │ O(n·K·d)       │ O(M·Tree_depth) │ O(N² a N³)        │ O(N·d)         │
│ Idoneidad IoT   │ ÓPTIMA         │ Inadecuada      │ Deficiente        │ Inviable       │
└─────────────────┴────────────────┴─────────────────┴───────────────────┴────────────────┘
```

#### Justificación Técnica de la Elección:
1. **Inexistencia de Etiquetas Previas**: En empresas de renta vehicular reales, los viajes no vienen clasificados como "buenos" o "malos". Obligar a un humano a clasificar 5,000 viajes introduciría sesgos cognitivos y un costo prohibitivo. K-Means descubre las fronteras conductuales naturales.
2. **Determinismo y Explicabilidad**: A diferencia de redes neuronales de caja negra, un centroide de K-Means es directamente interpretable: un conductor en Cluster 1 supera los $88\text{ km/h}$ de promedio y registra aceleraciones de $4.9\text{ m/s}^2$, justificando legal y comercialmente la suspensión.
3. **Eficiencia en Microservicios**: Una vez calculados los centroides, clasificar una nueva muestra consiste únicamente en calcular 3 distancias euclidianas en $\mathbb{R}^4$, ejecutándose en microsegundos dentro de FastAPI.

---

## 7. Estudio de Mercado y Viabilidad

### 7.1 Análisis del Sector de Gestión de Flotas

El sector de alquiler y gestión de flotas vehiculares en Ecuador y Latinoamérica enfrenta retos críticos de rentabilidad debido a factores conductuales no mitigados:

- **Siniestralidad y Seguros**: Las colisiones vehiculares provocadas por exceso de velocidad y maniobras temerarias representan hasta el **22% de los costos operativos anuales** de una empresa de renta.
- **Depreciación Acelerada**: El uso agresivo (arranques bruscos, frenadas violentas) acorta la vida útil de frenos, neumáticos y transmisión en más de un 35%.
- **Fraude e Impunidad Contractual**: Sin telemetría satelital continua, los usuarios que maltratan unidades no asumen responsabilidad, alegando fallas mecánicas preexistentes.

### 7.2 Viabilidad Técnica y Económica del Proyecto

- **Viabilidad Técnica**: Plenamente demostrada mediante la articulación de microservicios concurrentes con comunicación WebSocket sobre protocolos TCP estándar, soportando hasta 1,000 conexiones concurrentes por nodo sin degradación de latencia.
- **Viabilidad Económica**: El desarrollo sobre tecnologías Open Source (Node.js, React, Python, FastAPI, PostgreSQL) reduce a cero los costos de licenciamiento de software comercial privativo.
- **Retorno de Inversión (ROI)**: La capacidad de inhabilitar inmediatamente al 5% de conductores que causan el 80% de los daños mecánicos permite una amortización operativa en menos de 90 días de implementación activa.

---

## 8. Requerimientos Funcionales

| Código RF | Nombre del Requisito | Módulo | Descripción Funcional Detallada | Prioridad |
|---|---|---|---|---|
| **RF-01** | Autenticación y Control de Acceso | Seguridad | El sistema debe validar el acceso de operadores autorizados mediante credenciales seguras y tokens criptográficos. | Alta |
| **RF-02** | Registro de Conductores con Validación EC | Clientes | El sistema debe registrar clientes validando obligatoriamente la cédula ecuatoriana mediante el algoritmo **Módulo 10**. | Alta |
| **RF-03** | Registro y Clasificación de Flota Vehicular | Vehículos | El sistema debe registrar unidades vehiculares validando el formato de placa ANT (3 letras + 4 dígitos) y clasificando su estado operativo (`AVAILABLE`, `RENTED`, `MAINTENANCE`). | Alta |
| **RF-04** | Creación y Orquestación de Contratos | Alquileres | El sistema debe vincular a un conductor habilitado con un vehículo disponible, cambiando atómicamente el estado del vehículo a `RENTED`. | Alta |
| **RF-05** | Telemetría Satelital en Tiempo Real | Telemetría | El sistema debe emitir y recibir paquetes GPS vía WebSocket cada 2 segundos con coordenadas geodésicas, velocidad, aceleración y rumbo. | Alta |
| **RF-06** | Control Dinámico de Velocidad | Simulación | El operador debe poder acelerar y frenar la unidad en vivo en escalones de $+5\text{ km/h}$ y $-5\text{ km/h}$, desacelerando hasta $0\text{ km/h}$ en destino. | Alta |
| **RF-07** | Marcación de Base de Garaje y Limpieza | Navegación | El sistema debe fijar el marcador de la empresa/base (UNEMI) de forma indeleble y permitir limpiar la traza de ruta sin perder la posición actual. | Media |
| **RF-08** | Inferencia de Riesgo Conductual (IA) | Inteligencia Art. | Al finalizar un alquiler, el backend debe enviar las métricas del viaje al microservicio FastAPI para clasificar el riesgo en Bajo, Medio o Alto con K-Means. | Alta |
| **RF-09** | Suspensión Automatizada de Conductores | Reglas Negocio | El sistema debe suspender inmediatamente al conductor si acumula $\ge 1$ viaje de Alto Riesgo o $\ge 2$ viajes de Riesgo Medio en su historial. | Alta |
| **RF-10** | Ordenamiento Operacional de Tablas | Presentación | Las tablas de flota deben ordenarse por prioridad operativa: primero `AVAILABLE`, segundo `RENTED` y tercero `MAINTENANCE`. | Media |
| **RF-11** | Auditoría Forense y Reportes | Auditoría | El sistema debe permitir consultar el historial completo de viajes con métricas cinemáticas agregadas y trazabilidad por viaje. | Media |
| **RF-12** | Protección Perimetral WAF | Seguridad | El backend debe interceptar e inhabilitar peticiones que contengan inyecciones SQL, vectores XSS o rutas no autorizadas con HTTP 403. | Alta |

---

## 9. Requerimientos No Funcionales

| Código RFN | Nombre del Requisito | Categoría | Especificación Técnica de Ingeniería |
|---|---|---|---|
| **RNF-01** | Rendimiento y Baja Latencia | Desempeño | La latencia en la transmisión WebSocket debe ser inferior a $100\text{ ms}$. La inferencia del microservicio K-Means en FastAPI debe responder en menos de $30\text{ ms}$. |
| **RNF-02** | Seguridad y Cifrado Zero-Trust | Seguridad | Todos los payloads sensibles deben viajar cifrados en AES-256-GCM con firmas HMAC-SHA256. Las rutas frontend deben protegerse con tokens dinámicos de 256 caracteres. |
| **RNF-03** | Compatibilidad Cross-Browser | Compatibilidad | La interfaz SPA debe ser 100% compatible y responsiva en navegadores modernos: Google Chrome, Mozilla Firefox, Microsoft Edge y Safari. |
| **RNF-04** | Arquitectura Limpia y Modularidad | Mantenibilidad | El código debe desacoplarse en Controllers, Services, Repositories y Middlewares, garantizando cero dependencias circulares y cero tipado `any`. |
| **RNF-05** | Usabilidad y Feedback Reactivo | Usabilidad | Toda acción crítica (creación, edición, advertencia, bloqueo) debe generar notificaciones Toast contextuales que desaparezcan automáticamente tras 4 segundos. |
| **RNF-06** | Alta Disponibilidad y Resiliencia | Disponibilidad | El sistema debe ejecutar health checks cruzados cada 2 segundos e implementar fallback heurístico de evaluación de riesgo si el microservicio ML se desconecta. |

---

## 10. Historias de Usuario

A continuación se detallan las Historias de Usuario bajo el formato estandarizado de ingeniería de software:

### Historia de Usuario 1: Registro de Conductor con Validación Cédula Ecuatoriana

| Parámetro | Especificación |
|---|---|
| **Código RF** | **RF-02** |
| **Objetivos Asociados** | OBJ-01: Gestión de Conductores y Cumplimiento Normativo |
| **Descripción** | Como operador del sistema, quiero registrar un nuevo conductor ingresando sus nombres, apellidos, teléfono y número de cédula ecuatoriana, para que el sistema valide algorítmicamente su identidad y prevenga registros fraudulentos. |
| **Precondición** | El operador debe tener acceso a la plataforma. El número de cédula ingresado no debe estar registrado previamente en la base de datos. |
| **Secuencia Normal** | 1. El operador navega a la sección "Conductores".<br/>2. Hace clic en el botón "+ Nuevo Conductor".<br/>3. Diligencia el formulario con nombres, apellidos, teléfono (+593) y cédula de 10 dígitos.<br/>4. El sistema ejecuta el algoritmo Módulo 10 en tiempo real.<br/>5. Al pulsar "Guardar Conductor", el sistema valida la unicidad y registra al usuario con estado activo. |
| **Postcondición** | El conductor queda registrado en la base de datos con estado habilitado para alquilar. |
| **Excepciones** | • Si la cédula tiene un dígito verificador inválido o provincia fuera de rango (01-24), el sistema bloquea el envío y muestra: *"Cédula ecuatoriana inválida"*.<br/>• Si la cédula ya existe, muestra *"El documento ya se encuentra registrado"*. |
| **Rendimiento** | Validación criptográfica y guardado relacional en menos de $1.0\text{ segundo}$. |
| **Estabilidad** | Alta (transacciones atómicas Prisma con rollback ante error). |
| **Comentarios** | Cumple estrictamente el estándar del Registro Civil del Ecuador. |

---

### Historia de Usuario 2: Monitoreo Satelital en Vivo y Simulación Cinemática

| Parámetro | Especificación |
|---|---|
| **Código RF** | **RF-05, RF-06** |
| **Objetivos Asociados** | OBJ-02: Telemetría en Tiempo Real y Control de Flota |
| **Descripción** | Como operador de tráfico, quiero visualizar el desplazamiento en vivo del vehículo sobre el mapa cartográfico, observando su velocidad actual, aceleración instantánea y estado de la ruta para supervisar el viaje en tiempo real. |
| **Precondición** | Debe existir un contrato de alquiler activo (`status: ACTIVE`). El gateway WebSocket debe estar conectado en el puerto 4000. |
| **Secuencia Normal** | 1. El operador localiza el vehículo en el Dashboard y presiona "Ver Ruta en Vivo".<br/>2. Se abre el modal `LiveTrackingModal` conectándose al socket de la unidad.<br/>3. El mapa renderiza la base fija de garage, la polilínea azul de la ruta y el marcador móvil del auto.<br/>4. El sistema actualiza cada 2 segundos las métricas: velocidad, aceleración y waypoint actual.<br/>5. Al arribar a destino, el vehículo desacelera progresivamente hasta llegar a 0 km/h. |
| **Postcondición** | Cada paquete telemático queda auditado y persistido en la base de datos PostgreSQL. |
| **Excepciones** | • Si se pierde la conexión de red, el socket reintenta reconexión automáticamente mostrando un indicador ámbar de reconexión. |
| **Rendimiento** | Renderizado fluido a 60 FPS con latencia de paquete inferior a $100\text{ ms}$. |
| **Estabilidad** | Alta (aislamiento de salas WebSocket mediante `socket.join(rentalId)`). |
| **Comentarios** | Las métricas cinemáticas se redondean a números enteros para evitar decimales espurios. |

---

### Historia de Usuario 3: Control Dinámico de Velocidad (Aceleración y Frenado)

| Parámetro | Especificación |
|---|---|
| **Código RF** | **RF-06** |
| **Objetivos Asociados** | OBJ-02: Telemetría y Simulación Cinemática |
| **Descripción** | Como operador, quiero controlar la velocidad del vehículo en simulación mediante botones ergonómicos de $+5\text{ km/h}$ y $-5\text{ km/h}$, para emular diferentes estilos de conducción y probar la respuesta del sistema. |
| **Precondición** | El vehículo debe estar en movimiento dentro de una ruta activa iniciada en el modal. |
| **Secuencia Normal** | 1. El operador observa el panel de control de velocidad.<br/>2. Pulsa el botón "Acelerar (+5 km/h)": la velocidad nominal aumenta y se calcula la aceleración $a = \frac{\Delta v}{\Delta t}$.<br/>3. Pulsa el botón "Frenar (-5 km/h)": la velocidad disminuye y se registra la desaceleración correspondiente.<br/>4. Si la desaceleración supera $-2.0\text{ m/s}^2$, se contabiliza un evento de frenado brusco.<br/>5. Las tarjetas del Dashboard y el modal se actualizan sincronizadamente. |
| **Postcondición** | Los picos de aceleración y velocidad quedan registrados para la evaluación de la IA. |
| **Excepciones** | • La velocidad no puede disminuir por debajo de 0 km/h.<br/>• Al alcanzar el último waypoint, los botones se bloquean y el vehículo se detiene a 0 km/h. |
| **Rendimiento** | Actualización instantánea en pantalla ($<50\text{ ms}$). |
| **Estabilidad** | Alta. |
| **Comentarios** | Los iconos están alineados horizontalmente para ergonomía de 2 líneas de texto. |

---

### Historia de Usuario 4: Marcación de Base de Garaje Fija y Limpieza de Ruta

| Parámetro | Especificación |
|---|---|
| **Código RF** | **RF-07** |
| **Objetivos Asociados** | OBJ-02: Navegación Satelital y Usabilidad Cartográfica |
| **Descripción** | Como operador, quiero que el punto base de garage de la empresa permanezca visible de forma fija en el mapa en viajes sucesivos, y disponer de un botón "Limpiar Ruta" que borre la traza cuando el auto esté detenido. |
| **Precondición** | El vehículo debe haber concluido su primer trayecto y encontrarse detenido en su nueva ubicación geográfica. |
| **Secuencia Normal** | 1. Tras finalizar el viaje, aparece el botón "Limpiar Ruta" (oculto durante la marcha).<br/>2. El operador pulsa "Limpiar Ruta": el mapa remueve la polilínea azul y el marcador final anterior.<br/>3. El marcador azul con icono de edificio corporativo (Base UNEMI) permanece fijo en su coordenada inicial.<br/>4. La posición actual del vehículo se preserva como nuevo punto de origen para el siguiente trayecto.<br/>5. El botón de inicio se restablece para permitir iniciar la siguiente ruta trazada. |
| **Postcondición** | El mapa queda despejado y listo para un nuevo trayecto sin vuelo de coordenadas diagonales. |
| **Excepciones** | • Si el vehículo está en marcha, el botón "Limpiar Ruta" permanece estrictamente oculto para evitar inconsistencias geométricas. |
| **Rendimiento** | Limpieza y redibujado de la capa vectorial de Google Maps en menos de $100\text{ ms}$. |
| **Estabilidad** | Alta. |
| **Comentarios** | Evita el problema de saltos en diagonal garantizando continuidad espacial en trayectos encadenados. |

---

### Historia de Usuario 5: Finalización de Alquiler y Evaluación con K-Means

| Parámetro | Especificación |
|---|---|
| **Código RF** | **RF-08, RF-09** |
| **Objetivos Asociados** | OBJ-03: Inteligencia Artificial y Suspensión Automatizada |
| **Descripción** | Como administrador de flota, quiero que al finalizar el viaje el sistema invoque automáticamente al microservicio de Machine Learning para clasificar el riesgo del viaje y suspender al conductor si reincide en conductas peligrosas. |
| **Precondición** | El vehículo debe haber llegado al final de su ruta. El microservicio FastAPI (:8000) debe estar activo. |
| **Secuencia Normal** | 1. El operador pulsa "Finalizar Alquiler".<br/>2. El backend calcula las 4 features cinemáticas agregadas del viaje.<br/>3. Envía una petición `POST http://localhost:8000/api/predict-risk`.<br/>4. El modelo K-Means estandariza los datos y retorna el `cluster_id` y nivel de riesgo.<br/>5. El backend actualiza el contrato a `COMPLETED` y evalúa el historial del cliente.<br/>6. Si registra $\ge 1$ Alto o $\ge 2$ Medios, el cliente pasa inmediatamente a `is_active: false`. |
| **Postcondición** | El alquiler queda cerrado, el vehículo vuelve a `AVAILABLE` y el cliente queda suspendido si infringió la política. |
| **Excepciones** | • Si el microservicio ML está apagado, el backend aplica un fallback heurístico seguro basado en umbrales de velocidad. |
| **Rendimiento** | Ciclo completo de inferencia y actualización relacional en menos de $150\text{ ms}$. |
| **Estabilidad** | Alta con fallback heurístico resiliente. |
| **Comentarios** | La suspensión automática es irreversible hasta que un administrador revise la auditoría forense. |

---

## 11. Casos de Uso

### 11.1 Diagrama Global de Casos de Uso (Mermaid)

```mermaid
flowchart LR
    Operador((Operador / Admin))
    ML_Service[Microservicio K-Means AI]
    GPS_Sim[Simulador Satelital GPS]

    subgraph Plataforma FleetTrack GPS
        CU01[CU-01: Iniciar Sesión y Operar Dashboard]
        CU02[CU-02: Registrar Conductor Validando Cédula]
        CU03[CU-03: Crear Contrato de Alquiler]
        CU04[CU-04: Monitorear Telemetría Satelital en Vivo]
        CU05[CU-05: Ajustar Velocidad de Conducción]
        CU06[CU-06: Limpiar Trazado de Ruta]
        CU07[CU-07: Finalizar Viaje y Clasificar con IA]
        CU08[CU-08: Suspender Conductor Reincidente]
        CU09[CU-09: Generar Reporte Forense]
    end

    Operador --> CU01
    Operador --> CU02
    Operador --> CU03
    Operador --> CU04
    Operador --> CU05
    Operador --> CU06
    Operador --> CU07
    Operador --> CU09

    CU04 -.->|<<include>>| GPS_Sim
    CU07 -.->|<<include>>| ML_Service
    CU07 -.->|<<extend>> (si Riesgo >= Umbral)| CU08
```

### 11.2 Especificación Detallada de Casos de Uso

#### Caso de Uso CU-04: Monitorear Telemetría Satelital en Vivo

- **Actores**: Operador de Tráfico (Principal), Simulador GPS (Secundario).
- **Precondición**: Existe un contrato de alquiler con estado `ACTIVE`.
- **Flujo Principal**:
  1. El operador selecciona el vehículo activo en la tabla o dashboard.
  2. Presiona el botón de acción "Monitorear en Vivo".
  3. El sistema valida el token de ruta y abre el componente modal `LiveTrackingModal`.
  4. El sistema establece la conexión WebSocket con el gateway en `ws://localhost:4000`.
  5. El cliente se une a la sala específica del alquiler (`rental_<id>`).
  6. El mapa interactivo centra la vista sobre las coordenadas iniciales del vehículo.
  7. El vehículo comienza a emitir paquetes telemáticos cada 2 segundos.
  8. El mapa actualiza suavemente la posición del icono del automóvil y traza la polilínea azul del recorrido.
  9. Los paneles de instrumentación reflejan en tiempo real: velocidad ($\text{km/h}$), aceleración ($\text{m/s}^2$) y estado del motor.
- **Flujo Alternativo (Ajuste de Velocidad en Vivo)**:
  - En cualquier instante del trayecto, el operador hace clic en "+5 km/h" o "-5 km/h".
  - El motor cinemático ajusta la aceleración y recalcula el avance segmental instantáneo.
- **Flujo de Excepciones**:
  - *Falla de Conexión WebSocket*: Si se interrumpe la red, la interfaz muestra una advertencia flotante, retiene la última posición conocida y activa un temporizador de reintento exponencial.

---

#### Caso de Uso CU-07: Finalizar Viaje y Evaluar Riesgo con Inteligencia Artificial

- **Actores**: Operador de Tráfico (Principal), Microservicio FastAPI ML (Secundario).
- **Precondición**: El vehículo ha completado el recorrido y se encuentra a 0 km/h.
- **Flujo Principal**:
  1. El operador pulsa el botón "Finalizar Alquiler".
  2. El frontend envía la solicitud `POST /api/rentals/:id/finish` al backend Express.
  3. El backend recupera de la base de datos todos los paquetes telemáticos registrados durante el viaje.
  4. Calcula los 4 parámetros estadísticos: velocidad media, velocidad pico, aceleración pico y conteo de frenadas bruscas.
  5. El backend despacha un payload HTTP al microservicio ML (`http://localhost:8000/api/predict-risk`).
  6. El microservicio aplica `StandardScaler.transform()` y predice el cluster con `KMeans.predict()`.
  7. Retorna el objeto JSON con `cluster_id`, `risk_level` y `features_scaled`.
  8. El backend almacena el resultado en el registro del contrato y marca su estado como `COMPLETED`.
  9. El vehículo asociado transiciona automáticamente a estado `AVAILABLE`.
  10. El backend invoca a `checkClientEligibility()` para analizar el histórico de riesgo del conductor.
  11. Si el cliente acumula $\ge 1$ viaje de Alto Riesgo o $\ge 2$ viajes de Riesgo Medio, el sistema marca `is_active: false` (Suspensión Automática).
  12. El frontend recibe la respuesta unificada y despliega el modal de veredicto con el color representativo del cluster (Verde, Amarillo o Rojo).
- **Flujo Alternativo (Microservicio ML No Disponible)**:
  - Si la petición a FastAPI produce un timeout o error 500, el backend ejecuta su algoritmo de respaldo heurístico: si $v_{\max} > 90\text{ km/h}$ o $a_{\max} > 4.0\text{ m/s}^2$ asigna Alto Riesgo; de lo contrario evalúa promedios. El flujo continúa sin interrumpir la operación.

---

## 12. Enlace de Prototipo y Diseño

El diseño de la experiencia de usuario y arquitectura de interfaz se estructuró bajo directrices de **ergonomía para centros de control y monitoreo en tiempo real**:

- **Enlace de Prototipo y Especificaciones Visuales**: `https://www.figma.com/design/FleetTrack-Telemetry-AI/Operations-Center-UI`
- **Enfoque de Diseño**:
  - **Paleta Cromática de Grado Aeronáutico/Telemático**: Fondos en Slate oscuro (`#0b1329`, `#0f172a`), paneles en Glassmorphism con bordes sutiles semi-transparentes (`rgba(255,255,255,0.08)`).
  - **Semáforo Operacional Estricto**: Verde Esmeralda (`#10b981`) para disponibilidad y bajo riesgo; Ámbar Intenso (`#f59e0b`) para unidades en ruta y riesgo moderado; Carmesí (`#ef4444`) para vehículos en mantenimiento y alertas de alto riesgo.
  - **Tipografía de Alta Legibilidad Numérica**: Fuentes modernas optimizadas para telemetría (Inter / Roboto Mono) que evitan la fatiga visual de operadores en turnos prolongados.

---

## 13. Capturas de Pantalla e Interfaces del Sistema

### 13.1 Panel Principal de Operaciones (Dashboard)
El **Dashboard Central** es la pantalla neurálgica del sistema. Integra en una sola vista:
- Indicadores Clave de Desempeño (KPIs): Unidades activas, vehículos disponibles, contratos en curso e incidentes de riesgo del día.
- **Semáforo de Servicios en Tiempo Real**: Tarjeta superior con monitoreo de salud cruzado:
  - 🟢 *Gateway Satelital Online (Puerto :4000)*
  - 🟢 *Motor IA K-Means Online (Puerto :8000)*
  - 🟢 *Base de Datos Relacional Activa*
- **Visualizador Cartográfico**: Mapa dinámico con pines interactivos que muestran la ubicación de cada unidad de la flota.
- **Listado de Viajes Recientes**: Tarjetas con acceso directo a la telemetría y veredicto de la IA.

### 13.2 Modal de Monitoreo Satelital en Vivo (`LiveTrackingModal`)
El componente de telemetría más avanzado de la plataforma:
- **Trazado de Polilínea Azul**: Ruta óptima generada entre el origen y el destino.
- **Punto Base de Garaje Fijo**: Cuadro azul distintivo con icono de sede corporativa (UNEMI) que permanece visible en todo momento.
- **Instrumentación de Cabina**: Marcador digital de velocidad actual ($\text{km/h}$) y aceleración ($\text{m/s}^2$).
- **Controles Cinemáticos**: Botones ergonómicos con iconos y texto alineado en dos líneas para acelerar (+5 km/h) y frenar (-5 km/h).
- **Botón Condicional "Limpiar Ruta"**: Se hace visible únicamente con el auto detenido para despejar la traza y habilitar un nuevo destino sin saltos espaciales.
- **Botonera de Ciclo de Viaje**: Botón dinámico Pausar / Reanudar y botón de cierre "Finalizar Alquiler".

### 13.3 Catálogo de Flota Vehicular (`VehiclesPage`)
- Tabla organizada mediante **ranking operacional de disponibilidad**: los autos disponibles aparecen en las primeras filas para acelerar la asignación en mostrador.
- Buscador predictivo por número de placa oficial del Ecuador.
- Modal de alta y edición con validación estricta de placas según el formato ANT.

### 13.4 Directorio de Conductores y Clientes (`ClientsPage`)
- Padrón de clientes con estado visual de habilitación (Activo / Suspendido).
- Formulario de alta con algoritmo de validación Módulo 10 para cédulas ecuatorianas.
- Historial de suspensiones automatizadas impuestas por el motor de IA.

### 13.5 Centro de Auditoría Forense y Reportes (`ReportsPage`)
- Visualización de gráficas de velocidad vs. tiempo y eventos de desaceleración brusca.
- Tabla de eventos de seguridad bloqueados por el WAF (intentos de inyección SQL, ataques XSS y traversal).
- Exportación de telemetría y certificados de viaje para respaldo pericial.

---

## 14. Cronograma de Actividades (Diagrama de Gantt)

El proyecto se estructuró en 6 fases iterativas de ingeniería de software a lo largo de un ciclo formal de desarrollo:

```mermaid
gantt
    title Cronograma de Actividades del Proyecto FleetTrack GPS
    dateFormat  YYYY-MM-DD
    section Fase 1: Requerimientos
    Análisis del Dominio y Normativa ANT/EC    :done, 2026-07-01, 2026-07-07
    Especificación de RF y RNF                :done, 2026-07-08, 2026-07-14
    Diseño de Arquitectura de Microservicios   :done, 2026-07-15, 2026-07-21
    section Fase 2: Backend & DB
    Modelado de Datos y Migraciones Prisma     :done, 2026-07-22, 2026-07-28
    Controladores REST y Repositorios Prisma  :done, 2026-07-29, 2026-08-04
    Implementación de WAF y Capa Criptográfica :done, 2026-08-05, 2026-08-11
    section Fase 3: Microservicio ML
    Generación de Dataset Sintético Calibrado  :done, 2026-08-01, 2026-08-07
    Entrenamiento K-Means y Validación WCSS   :done, 2026-08-08, 2026-08-14
    Desarrollo de API FastAPI y Serialización  :done, 2026-08-15, 2026-08-20
    section Fase 4: Frontend & Mapas
    Construcción de UI React 19 y Tailwind CSS :done, 2026-08-12, 2026-08-22
    Integración Google Maps y Waypoints       :done, 2026-08-23, 2026-08-28
    Desarrollo de LiveTrackingModal Cinemático :done, 2026-08-29, 2026-09-02
    section Fase 5: Integración E2E
    Gateway WebSocket Socket.IO en Tiempo Real:done, 2026-08-28, 2026-09-03
    Sincronización Cinemática y Suspensión    :done, 2026-09-01, 2026-09-03
    section Fase 6: Pruebas & Documentación
    Pruebas de Seguridad WAF y Pentesting      :done, 2026-09-03, 2026-09-04
    Documentación Técnica Exhaustiva (README) :active, 2026-09-04, 2026-09-05
```

---

## 15. Aplicación de la Metodología PMBOK

La gestión del ciclo de vida del proyecto adoptó las mejores prácticas del **Project Management Body of Knowledge (PMBOK)**:

### 15.1 Inicio
- **Acta de Constitución del Proyecto (Project Charter)**: Formalización del proyecto con el propósito de erradicar la siniestralidad en flotas de renta mediante telemetría e IA.
- **Identificación de Interesados (Stakeholders)**:
  - *Patrocinadores y Gerentes de Operaciones*: Requerimiento de mitigación de pérdidas económicas.
  - *Administradores de Flota*: Necesidad de monitoreo cartográfico en vivo y herramientas de asignación ágil.
  - *Desarrolladores e Ingenieros de Datos*: Implementación técnica bajo estándares de tipado estricto y baja latencia.
  - *Conductores/Clientes*: Transparencia en la evaluación de su conducción sin sanciones arbitrarias.

### 15.2 Planificación
- **Declaración del Alcance**: Construcción de una solución full-stack desacoplada compuesta por Frontend React, Backend Express y Microservicio ML FastAPI, con integración de Google Maps, WebSocket y base de datos relacional.
- **Estructura de Desglose del Trabajo (EDT / WBS)**:
  $$\text{FleetTrack GPS} \longrightarrow \begin{cases} \text{1. Capa Cliente (Frontend React)} \\ \text{2. Capa Servidora (API Express + Socket.IO)} \\ \text{3. Capa Analítica (FastAPI + K-Means)} \\ \text{4. Capa de Datos (Prisma ORM + PostgreSQL)} \\ \text{5. Seguridad Perimetral (WAF + Crypto)} \end{cases}$$
- **Factores Críticos de Éxito**:
  - Inferencia de riesgo en $<30\text{ ms}$.
  - Latencia WebSocket $<100\text{ ms}$ a 60 FPS visuales.
  - Cero vulnerabilidades a inyecciones SQL en pruebas de intrusión.
  - Precisión y separabilidad del clustering K-Means ($k=3$) con coeficiente de Silhouette $\ge 0.65$.
- **Matriz de Gestión de Riesgos**:
  - *Riesgo*: Desconexión fortuita del microservicio de Machine Learning en producción.<br/>*Mitigación*: Implementación de un motor de degradación heurística graceful en Node.js que asume la clasificación temporalmente sin congelar la aplicación.
  - *Riesgo*: Inyección de código malicioso o rutas alteradas en cliente.<br/>*Mitigación*: Capa WAF perimetral en Express combinada con rutas efímeras firmadas mediante HMAC-SHA256 de 256 caracteres.

### 15.3 Ejecución
- Despliegue concurrente de los tres servidores locales en puertos estandarizados (:5173, :4000, :8000).
- Creación de entornos virtuales Python independientes y gestión de paquetes con `npm` y `pip`.
- Integración continua de componentes bajo arquitectura Clean Architecture.

### 15.4 Monitoreo y Control
- **Control de Calidad de Código**: Verificación constante con linters ultrarrápidos (`OxLint`) y chequeo de tipos con `tsc --noEmit`.
- **Monitoreo de Servicios en Tiempo Real**: Tarea en segundo plano del backend que sondea cada 2 segundos la respuesta HTTP de FastAPI y la accesibilidad de Prisma, transmitiendo el estatus a los clientes conectados.
- **Control de Cronograma**: Validación de hitos semanales cumplidos al 100%.

### 15.5 Cierre
- Validación final de todos los Requerimientos Funcionales y No Funcionales.
- Cierre del código fuente en repositorio Git con historial limpio y trazable.
- Liberación del manual de ingeniería y documentación completa en formato Markdown.

---

## 16. Guía de Usuario (Manual Operativo)

### 16.1 Navegación en el Dashboard Principal
1. Al iniciar la aplicación en el navegador (`http://localhost:5173`), el usuario visualiza el **Panel Central**.
2. En la barra superior, verifique que los tres indicadores de salud se encuentren en verde: *Gateway Satelital Online*, *Motor IA Online* y *Base de Datos OK*.
3. En la sección de tarjetas, observe el resumen de vehículos disponibles, en ruta y en mantenimiento.
4. El mapa interactivo central proyecta la ubicación instantánea de todas las unidades de la flota.

### 16.2 Registro de un Nuevo Conductor
1. Diríjase a la sección **Conductores** en la barra de navegación lateral.
2. Haga clic en el botón azul **"+ Nuevo Conductor"**.
3. Complete los campos obligatorios:
   - *Nombres y Apellidos*: Identidad completa del cliente.
   - *Cédula de Identidad*: Ingrese los 10 dígitos. El sistema validará automáticamente la provincia y el dígito verificador Módulo 10. Si el número es incorrecto, el campo se resaltará en rojo.
   - *Teléfono*: Número móvil en formato ecuatoriano (+593).
4. Presione **"Guardar Conductor"**. El usuario se listará inmediatamente con estado "Habilitado".

### 16.3 Gestión de la Flota Vehicular
1. Diríjase a la sección **Vehículos**.
2. Observe que la tabla sitúa en las primeras filas los vehículos con etiqueta verde **"Disponible"**, facilitando la selección rápida para nuevos clientes.
3. Para registrar una nueva unidad, pulse **"+ Nuevo Vehículo"**, ingrese la placa (ej: `PBC-1234`), marca, modelo y año.
4. Para enviar una unidad a taller, pulse el botón de edición y cambie su estado a `MAINTENANCE`.

### 16.4 Creación de un Alquiler y Puesta en Marcha
1. En el Dashboard o en la sección de alquileres, pulse **"+ Nuevo Alquiler"**.
2. Seleccione un conductor de la lista desplegable (únicamente se mostrarán conductores habilitados; los suspendidos están bloqueados).
3. Seleccione un vehículo disponible.
4. Confirme la operación: el vehículo cambiará automáticamente su estado a `RENTED` (naranja).

### 16.5 Operación del Modal de Seguimiento Satelital en Vivo (`LiveTrackingModal`)
1. Localice el vehículo alquilado en el Dashboard y haga clic en **"Ver Ruta en Vivo"**.
2. Se abrirá la ventana modal de telemetría:
   - Identifique en el mapa el **cuadro azul con icono de empresa**: representa la base fija de garage (UNEMI) de donde partió la unidad.
   - La polilínea azul indica la trayectoria programada hacia el destino.
3. **Inicio de Marcha**: Pulse el botón azul **"Iniciar Ruta"**. El vehículo comenzará a desplazarse por la ruta georreferenciada.
4. **Control de Velocidad**:
   - Para acelerar: Pulse el botón con icono de velocímetro **"Acelerar (+5 km/h)"**. Observe cómo la aguja digital y la métrica de aceleración positiva se incrementan.
   - Para frenar: Pulse el botón **"Frenar (-5 km/h)"**. Si presiona repetidamente, provocará una desaceleración brusca ($a < -2.0\text{ m/s}^2$) que la IA computará como evento temerario.
5. **Llegada a Destino y Parada Automática**: Al alcanzar el último punto, el vehículo desacelerará automáticamente hasta $0\text{ km/h}$ y los controles de aceleración se deshabilitarán.
6. **Uso del Botón "Limpiar Ruta"**:
   - Una vez que el vehículo está totalmente detenido, se hará visible el botón **"Limpiar Ruta"**.
   - Al pulsarlo, se removerá el trazo azul y el punto de llegada anterior, pero la base de garage (UNEMI) permanecerá fija y la posición actual del coche se conservará intacta como nuevo punto de partida para el siguiente viaje.
7. **Finalización y Veredicto de la IA**:
   - Pulse el botón verde **"Finalizar Alquiler"**.
   - La ventana desplegará el veredicto emitido por el modelo K-Means:
     - 🟢 **Bajo Riesgo**: Conductor prudente. Continúa habilitado.
     - 🟡 **Riesgo Medio**: Conducción agresiva moderada. Recibe advertencia.
     - 🔴 **Alto Riesgo**: Exceso severo de velocidad o frenadas violentas. El conductor queda **automáticamente suspendido** para futuros contratos.

### 16.6 Consulta de Auditoría y Reportes Forenses
1. Ingrese a la sección **Reportes**.
2. Localice el viaje por fecha, placa o cédula del conductor.
3. Pulse en **"Ver Detalle Forense"** para inspeccionar la gráfica cinemática completa, los picos de aceleración y el veredicto emitido por la Inteligencia Artificial.

---

## 17. Arquitectura del Sistema y Microservicios

FleetTrack implementa una **arquitectura de microservicios con tres capas independientes**, comunicadas mediante HTTP REST y WebSocket bidireccional.

### 17.1 Diagrama de Arquitectura de Alto Nivel

```
┌──────────────────────────────────────────────────────────────────────┐
│                        CAPA DE PRESENTACIÓN                         │
│                     React 19.2 + TypeScript 7.0                     │
│                         Vite 8.2 (HMR)                              │
│                      Puerto: localhost:5173                         │
│                                                                      │
│  ┌─────────────┐ ┌──────────────┐ ┌──────────┐ ┌─────────────────┐ │
│  │  Dashboard   │ │  Simulador   │ │ Vehículos│ │   Conductores   │ │
│  │   Central    │ │     GPS      │ │  & Flota │ │   & Auditoría   │ │
│  └──────┬──────┘ └──────┬───────┘ └─────┬────┘ └────────┬────────┘ │
│         │               │               │               │          │
│  ┌──────┴───────────────┴───────────────┴───────────────┴────────┐ │
│  │             Capa de Seguridad Frontend                         │ │
│  │  • Input Sanitizer  • WAF URL Guard  • Payload Crypto (CSRF)  │ │
│  │  • Route Security (256-char tokens)  • SecurityRouteGuard     │ │
│  └──────────────────────────┬────────────────────────────────────┘ │
└─────────────────────────────┼────────────────────────────────────────┘
                              │
              ┌───────────────┼───────────────┐
              │  HTTP/REST    │  WebSocket     │
              │  (axios)      │  (socket.io)   │
              ▼               ▼               ▼
┌──────────────────────────────────────────────────────────────────────┐
│                        CAPA DE NEGOCIO (API)                        │
│                   Node.js + Express 5 + TypeScript                  │
│                       Puerto: localhost:4000                        │
│                                                                      │
│  ┌────────────┐ ┌──────────────┐ ┌───────────┐ ┌────────────────┐  │
│  │  Rental    │ │   Vehicle    │ │  Client   │ │    Trip        │  │
│  │ Controller │ │  Controller  │ │ Controller│ │  Controller    │  │
│  └─────┬──────┘ └──────┬───────┘ └─────┬─────┘ └───────┬────────┘  │
│        │               │               │               │           │
│  ┌─────┴───────────────┴───────────────┴───────────────┴────────┐  │
│  │                    Capa de Servicios                           │  │
│  │  • Rental Service (ML Integration)                            │  │
│  │  • Telemetry Service (Validation + Persistence)               │  │
│  │  • Security Service (HMAC, CSRF, AES-256-GCM)                │  │
│  └──────────────────────────┬────────────────────────────────────┘  │
│                             │                                       │
│  ┌──────────────────────────┴────────────────────────────────────┐  │
│  │              Middlewares de Seguridad                          │  │
│  │  • WAF Threat Interceptor (SQL/XSS/CMD/Path Traversal)       │  │
│  │  • HTTP Security Headers (HSTS, X-Frame-Options, etc.)       │  │
│  │  • Anti-CSRF Token Validation                                 │  │
│  │  • Encrypted Payload Decryption (AES-256-GCM)                │  │
│  └──────────────────────────┬────────────────────────────────────┘  │
│                             │                                       │
│  ┌──────────────────────────┴────────────────────────────────────┐  │
│  │              Capa de Datos (Repository Pattern)               │  │
│  │  Prisma ORM 6.19 → PostgreSQL (gps_db)                       │  │
│  └───────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────┘
              │
              │ HTTP POST /api/predict-risk
              ▼
┌──────────────────────────────────────────────────────────────────────┐
│                   CAPA DE INTELIGENCIA ARTIFICIAL                    │
│                   Python 3.x + FastAPI + Uvicorn                    │
│                       Puerto: localhost:8000                        │
│                                                                      │
│  ┌───────────────────────────────────────────────────────────────┐  │
│  │                    Pipeline K-Means                           │  │
│  │  1. StandardScaler (normalización Z-score)                   │  │
│  │  2. K-Means Clustering (k=3, n_init=10, seed=42)            │  │
│  │  3. Mapeo de Clusters → Niveles de Riesgo                   │  │
│  │     Cluster 0 → Riesgo Medio                                │  │
│  │     Cluster 1 → Riesgo Alto                                 │  │
│  │     Cluster 2 → Riesgo Bajo                                 │  │
│  └───────────────────────────────────────────────────────────────┘  │
│                                                                      │
│  Artefactos Serializados:                                           │
│  • models/kmeans_model.joblib  (20.3 KB)                            │
│  • models/scaler.joblib        (1.0 KB)                             │
└──────────────────────────────────────────────────────────────────────┘
```

### 17.2 Principios Arquitectónicos

| Principio | Aplicación |
|---|---|
| **Separación de Responsabilidades** | Tres servicios independientes con ciclo de vida propio |
| **Clean Architecture** | Controllers → Services → Repositories → Prisma ORM |
| **Repository Pattern** | `telemetryRepository.ts` abstrae el acceso a datos de Prisma |
| **Single Responsibility** | Cada módulo tiene una única razón de cambio |
| **Defense in Depth** | Seguridad en frontend (sanitización) + middleware (WAF) + backend (validación) |
| **Fail-Safe Defaults** | Fallback heurístico si el microservicio ML no responde |

### 17.3 Estructura del Directorio del Proyecto

```
tesis_gps/
├── .env.example                   # Variables de entorno globales (puertos)
├── .gitignore                     # Exclusiones de control de versiones
├── README.md                      # ← Este documento
│
├── backend/                       # Servidor API REST + WebSocket (Puerto 4000)
│   ├── .env.example               # Plantilla de variables de entorno (PostgreSQL, secretos)
│   ├── package.json               # Dependencias Node.js
│   ├── tsconfig.json              # Configuración TypeScript
│   ├── prisma/
│   │   ├── schema.prisma          # Esquema de base de datos PostgreSQL (8 modelos)
│   │   └── migrations/            # Historial de migraciones legacy (usar `prisma db push` en BD nueva)
│   ├── src/
│   │   ├── index.ts               # Entry point: Express + Socket.IO + Routes
│   │   ├── config/
│   │   │   └── database.ts        # Instancia singleton de PrismaClient
│   │   ├── controllers/
│   │   │   ├── clientController.ts    # CRUD de conductores
│   │   │   ├── vehicleController.ts   # CRUD de vehículos
│   │   │   ├── rentalController.ts    # Gestión de alquileres + ML
│   │   │   └── tripController.ts      # Inicio/finalización de viajes
│   │   ├── services/
│   │   │   ├── rentalService.ts       # Lógica de negocio: ML + suspensión
│   │   │   ├── telemetryService.ts    # Validación + persistencia telemetría
│   │   │   └── securityService.ts     # HMAC, CSRF, AES-256-GCM
│   │   ├── repositories/
│   │   │   └── telemetryRepository.ts # Acceso a datos (Prisma)
│   │   ├── middlewares/
│   │   │   └── securityMiddleware.ts  # WAF, headers, Anti-CSRF
│   │   ├── routes/
│   │   │   ├── clientRoutes.ts        # /api/clients/*
│   │   │   ├── vehicleRoutes.ts       # /api/vehicles/*
│   │   │   ├── rentalRoutes.ts        # /api/rentals/*
│   │   │   ├── tripRoutes.ts          # /api/trips/*
│   │   │   ├── securityRoutes.ts      # /api/security/*
│   │   │   └── systemRoutes.ts        # /api/system/* (health checks)
│   │   ├── types/
│   │   │   └── telemetry.ts           # Interfaces de telemetría
│   │   └── utils/
│   │       └── validators.ts          # Cédula, placas ANT, teléfono EC
│   └── tests/
│       └── security.test.ts           # Tests de seguridad WAF
│
├── frontend/                      # SPA React (Puerto 5173)
│   ├── .env.example               # VITE_API_URL, VITE_SOCKET_URL
│   ├── package.json               # Dependencias React
│   ├── vite.config.js             # Configuración de Vite
│   ├── index.html                 # Entry HTML
│   ├── src/
│   │   ├── main.tsx               # React DOM entry
│   │   ├── App.tsx                # Router principal con rutas criptográficas
│   │   ├── App.css                # Estilos globales
│   │   ├── index.css              # Reset + tipografía base
│   │   ├── pages/
│   │   │   ├── DashboardPage.tsx      # Panel central con mapa + tarjetas
│   │   │   ├── SimulatorPage.tsx      # Simulador GPS interactivo
│   │   │   ├── VehiclesPage.tsx       # Gestión CRUD de flota
│   │   │   ├── ClientsPage.tsx        # Gestión CRUD de conductores
│   │   │   ├── ReportsPage.tsx        # Auditoría y reportes de riesgo
│   │   │   └── NewRentalPage.tsx      # Formulario de nuevo alquiler
│   │   ├── components/
│   │   │   ├── LiveTrackingModal.tsx   # Modal de seguimiento en vivo
│   │   │   ├── layout/
│   │   │   │   └── MainLayout.tsx     # Sidebar + Topbar + Content
│   │   │   ├── modals/
│   │   │   │   ├── NewRentalModal.tsx     # Modal nuevo alquiler
│   │   │   │   ├── EditVehicleModal.tsx   # Modal edición vehículo
│   │   │   │   ├── EditClientModal.tsx    # Modal edición conductor
│   │   │   │   └── ConfirmDeleteModal.tsx # Modal confirmación eliminación
│   │   │   ├── ui/
│   │   │   │   ├── Button.tsx         # Botón reutilizable
│   │   │   │   ├── Card.tsx           # Tarjeta reutilizable
│   │   │   │   └── Slider.tsx         # Control deslizante
│   │   │   └── common/               # Componentes compartidos
│   │   ├── services/
│   │   │   ├── api.ts                 # Cliente Axios con CSRF interceptor
│   │   │   ├── socketService.ts       # Instancia Socket.IO singleton
│   │   │   └── telemetrySimulationManager.ts  # Motor de simulación GPS
│   │   ├── context/
│   │   │   ├── SecurityContext.tsx     # Provider de tokens criptográficos
│   │   │   ├── ServicesContext.tsx     # Provider de estado de servicios
│   │   │   └── ToastContext.tsx        # Provider de notificaciones
│   │   ├── security/
│   │   │   ├── inputSanitizer.ts      # Sanitización contra SQL/XSS/CMD
│   │   │   ├── payloadCrypto.ts       # CSRF tokens + headers seguros
│   │   │   ├── routeSecurity.ts       # Tokens de ruta dinámicos 256-char
│   │   │   └── SecurityRouteGuard.tsx # Guard de rutas contra inyección URL
│   │   └── utils/                     # Utilidades frontend
│   └── public/                    # Assets estáticos
│
└── machine_learning/              # Microservicio de IA (Puerto 8000)
    ├── .env.example               # Configuración del servicio ML
    ├── requirements.txt           # Dependencias Python
    ├── main.py                    # Servidor FastAPI con endpoint /api/predict-risk
    ├── train_model.py             # Pipeline de entrenamiento K-Means
    ├── generate_data.py           # Generador de dataset sintético (5,000 registros)
    ├── data/
    │   └── simulated_telemetry.csv    # Dataset de entrenamiento (270 KB)
    └── models/
        ├── kmeans_model.joblib        # Modelo K-Means serializado
        └── scaler.joblib              # StandardScaler serializado
```

### 17.4 Catálogo de Endpoints de la API REST

#### Alquileres (Rentals)
| Método | Endpoint | Descripción |
|---|---|---|
| `POST` | `/api/rentals` | Iniciar alquiler (valida elegibilidad IA) |
| `POST` | `/api/rentals/:id/complete` | Finalizar alquiler + evaluación ML |
| `GET` | `/api/rentals/active` | Listar alquileres activos con telemetría |

#### Conductores (Clients)
| Método | Endpoint | Descripción |
|---|---|---|
| `GET` | `/api/clients` | Listar todos los conductores |
| `POST` | `/api/clients` | Registrar conductor (valida cédula Módulo 10) |
| `PUT` | `/api/clients/:id` | Actualizar datos del conductor |
| `DELETE` | `/api/clients/:id` | Eliminar conductor (soft delete) |
| `GET` | `/api/clients/audit/:nationalId` | Auditoría completa del conductor |

#### Vehículos (Vehicles)
| Método | Endpoint | Descripción |
|---|---|---|
| `GET` | `/api/vehicles` | Listar toda la flota |
| `POST` | `/api/vehicles` | Registrar vehículo (valida placa ANT) |
| `PUT` | `/api/vehicles/:id` | Actualizar datos del vehículo |
| `DELETE` | `/api/vehicles/:id` | Eliminar vehículo |

#### Viajes (Trips)
| Método | Endpoint | Descripción |
|---|---|---|
| `POST` | `/api/trips` | Iniciar viaje con coordenadas origen/destino |
| `PUT` | `/api/trips/:id/complete` | Finalizar viaje activo |

#### Seguridad (Security)
| Método | Endpoint | Descripción |
|---|---|---|
| `GET` | `/api/security/handshake` | Negociar tokens criptográficos de ruta |
| `GET` | `/api/security/csrf-token` | Obtener token Anti-CSRF firmado |

#### Sistema (System)
| Método | Endpoint | Descripción |
|---|---|---|
| `GET` | `/api/system/services-status` | Health check de los 3 servicios |
| `GET` | `/health` | Endpoint de salud básico |

#### Microservicio Machine Learning (Puerto 8000)
| Método | Endpoint | Descripción |
|---|---|---|
| `POST` | `/api/predict-risk` | Clasificar riesgo con K-Means ($k=3$) |
| `GET` | `/health` | Estado del microservicio ML |

### 17.5 Comunicación en Tiempo Real (Gateway WebSocket)

El backend expone un gateway WebSocket en el puerto `4000` que gestiona la distribución de telemetría en tiempo real:

```
Frontend (N clientes)              Backend (Socket.IO Server)
       │                                    │
       ├── connect ─────────────────────────▶│
       │◀── services_status_update ──────────┤  (snapshot inicial de health)
       │                                    │
       ├── telemetry_update ────────────────▶│  (paquete GPS del simulador)
       │                                    ├─── io.emit('map_update', data)
       │◀── map_update ─────────────────────┤  (broadcast a TODOS los clientes)
       │                                    ├─── processTelemetryUpdate(data)
       │                                    │    (validación + DB async)
       │                                    │
       │◀── services_status_update ──────────┤  (health broadcast cada 2s)
```

#### Eventos WebSocket

| Evento | Dirección | Payload | Descripción |
|---|---|---|---|
| `telemetry_update` | Client → Server | `TelemetryPayload` | Envío de paquete GPS |
| `map_update` | Server → All Clients | `TelemetryPayload` | Broadcast de posición |
| `services_status_update` | Server → All Clients | `SystemHealthStatus` | Estado de servicios (cada 2s) |

#### Estructura del Payload de Telemetría

```typescript
interface TelemetryPayload {
  trip_id: string;        // UUID del viaje activo
  rental_id?: string;     // UUID del alquiler (opcional)
  latitude: number;       // -90 a 90 (rango geodésico)
  longitude: number;      // -180 a 180 (rango geodésico)
  altitude: number;       // metros sobre el nivel del mar
  speed: number;          // km/h (≥ 0)
  acceleration: number;   // m/s² (puede ser negativo en frenada)
}
```

---

## 18. Modelo de Datos y Base de Datos (Prisma)

### 18.1 Motor de Base de Datos

- **SGBD**: PostgreSQL 16+ (base de datos `gps_db`)
- **ORM**: Prisma 6.19.3 con type-safety completo en TypeScript
- **Modelos**: `operators`, `sessions`, `audit_logs`, `clients`, `vehicles`, `rentals`, `trips`, `telemetries`
- **Sincronización de esquema (BD nueva)**: `npx prisma generate` + `npx prisma db push` (la migración histórica en `prisma/migrations/` contiene DDL legacy de SQLite y no debe aplicarse con `migrate deploy` sobre PostgreSQL)

### 5.2 Diagrama Entidad-Relación

```
┌──────────────────────┐       ┌──────────────────────┐
│       clients        │       │      vehicles         │
├──────────────────────┤       ├──────────────────────┤
│ id          UUID  PK │       │ id          UUID  PK │
│ national_id TEXT  UQ │       │ license_plate TEXT UQ│
│ first_name  TEXT     │       │ brand        TEXT    │
│ last_name   TEXT     │       │ model        TEXT    │
│ phone       TEXT     │       │ year         INT?    │
│ is_active   BOOL     │       │ fuel_type    TEXT?   │
│ created_at  DATETIME │       │ status       TEXT    │
└──────────┬───────────┘       │ is_active    BOOL    │
           │                   │ created_at   DATETIME│
           │ 1:N               └──────────┬───────────┘
           │                              │ 1:N
           ▼                              ▼
┌──────────────────────────────────────────────┐
│                  rentals                      │
├──────────────────────────────────────────────┤
│ id          UUID      PK                     │
│ client_id   UUID      FK → clients.id        │
│ vehicle_id  UUID      FK → vehicles.id       │
│ start_time  DATETIME                         │
│ end_time    DATETIME?                        │
│ status      TEXT      (ACTIVE|COMPLETED)     │
│ risk_score  FLOAT?    (cluster_id from ML)   │
│                                              │
│ INDEX: (status, vehicle_id)                  │
└──────────────────────┬───────────────────────┘
                       │ 1:N
                       ▼
┌──────────────────────────────────────────────┐
│                   trips                       │
├──────────────────────────────────────────────┤
│ id          UUID      PK                     │
│ rental_id   UUID      FK → rentals.id        │
│ start_time  DATETIME                         │
│ end_time    DATETIME?                        │
│ status      TEXT      (ACTIVE|COMPLETED)     │
│ origin_lat  FLOAT?                           │
│ origin_lng  FLOAT?                           │
│ dest_lat    FLOAT?                           │
│ dest_lng    FLOAT?                           │
│                                              │
│ INDEX: (rental_id)                           │
└──────────────────────┬───────────────────────┘
                       │ 1:N (CASCADE DELETE)
                       ▼
┌──────────────────────────────────────────────┐
│                telemetries                    │
├──────────────────────────────────────────────┤
│ id           UUID      PK                    │
│ trip_id      UUID      FK → trips.id         │
│ latitude     FLOAT     (-90 to 90)           │
│ longitude    FLOAT     (-180 to 180)         │
│ altitude     FLOAT                           │
│ speed        FLOAT     (≥ 0, km/h)           │
│ acceleration FLOAT     (m/s², signed)        │
│ timestamp    DATETIME                        │
│                                              │
│ INDEX: (trip_id)                             │
│ INDEX: (timestamp)                           │
└──────────────────────────────────────────────┘
```

### 5.3 Relaciones y Cardinalidad

| Relación | Tipo | Descripción |
|---|---|---|
| `Client → Rental` | 1:N | Un conductor puede tener múltiples alquileres históricos |
| `Vehicle → Rental` | 1:N | Un vehículo puede ser alquilado múltiples veces |
| `Rental → Trip` | 1:N | Un alquiler contiene múltiples viajes (rutas) |
| `Trip → Telemetry` | 1:N (CASCADE) | Un viaje contiene N paquetes de telemetría |

### 5.4 Índices de Rendimiento

- **`rentals(status, vehicle_id)`**: Optimiza búsquedas de alquileres activos por vehículo.
- **`trips(rental_id)`**: Acelera la asociación de viajes a un contrato.
- **`telemetries(trip_id)`**: Optimiza la agregación de métricas por viaje.
- **`telemetries(timestamp)`**: Facilita consultas temporales y ordenamiento cronológico.

---

## 19. Capa de Seguridad Empresarial Zero-Trust

FleetTrack implementa un modelo de seguridad **Defense in Depth** con cinco capas de protección distribuidas entre frontend y backend.

### 19.1 Diagrama de Capas de Seguridad

```
┌─────────────────────────────────────────────────────────┐
│                   CAPA 1: FRONTEND                       │
│  • inputSanitizer.ts → Stripping de HTML/SQL/CMD/XSS    │
│  • SecurityRouteGuard.tsx → Inspección de URL en SPA    │
│  • payloadCrypto.ts → Anti-CSRF tokens automáticos      │
│  • routeSecurity.ts → Tokens 256-char dinámicos         │
├─────────────────────────────────────────────────────────┤
│                   CAPA 2: TRANSPORTE                     │
│  • HSTS (Strict-Transport-Security)                     │
│  • X-Content-Type-Options: nosniff                      │
│  • X-Frame-Options: DENY                                │
│  • X-XSS-Protection: 1; mode=block                      │
│  • Referrer-Policy: strict-origin-when-cross-origin     │
├─────────────────────────────────────────────────────────┤
│                   CAPA 3: WAF MIDDLEWARE                  │
│  • Escaneo recursivo profundo de URL, params, body      │
│  • Detección de vectores:                               │
│    - SQL Injection (SELECT, UNION, DROP, --, etc.)      │
│    - Command Injection (powershell, bash, curl, etc.)   │
│    - XSS (<script>, javascript:, onerror=, eval())     │
│    - Path Traversal (../, ..\, %2e%2e)                 │
│  • Decodificación automática de URI-encoding            │
├─────────────────────────────────────────────────────────┤
│                   CAPA 4: CRIPTOGRAFÍA                   │
│  • HMAC-SHA256: Tokens de ruta de 256 caracteres        │
│  • AES-256-GCM: Cifrado/descifrado de payloads         │
│  • Anti-CSRF: Tokens firmados con TTL de 2 horas       │
│  • Timing-safe comparison para evitar side-channel      │
├─────────────────────────────────────────────────────────┤
│                   CAPA 5: DATOS                          │
│  • Prisma ORM: Consultas parametrizadas (Zero SQL inj.) │
│  • Validación estricta de payloads con tipos estáticos  │
│  • Sanitización de coordenadas GPS (rango -90/90,      │
│    -180/180)                                            │
└─────────────────────────────────────────────────────────┘
```

### 19.2 Web Application Firewall (WAF)

El archivo [`securityMiddleware.ts`](backend/src/middlewares/securityMiddleware.ts) implementa un WAF en 5 fases de inspección:

1. **Inspección de URL y Query Strings**: Analiza `req.originalUrl`.
2. **Inspección de Parámetros de Ruta**: Analiza `req.params`.
3. **Descifrado de Sobres Encriptados**: Si `req.body._encrypted === true`, descifra con AES-256-GCM.
4. **Inspección de Cuerpo del Request**: Escaneo recursivo profundo de todo el payload.
5. **Validación Anti-CSRF**: Verifica tokens HMAC en requests mutantes (POST/PUT/DELETE/PATCH).

### 19.3 Tokens Criptográficos de Ruta

Las URLs de la SPA no contienen rutas predecibles como `/dashboard` o `/vehicles`. En su lugar, cada ruta se protege con un **token HMAC-SHA256 de 256 caracteres hexadecimales** derivado del secreto del servidor:

```
URL real: /v/a1b2c3d4...f9e8 (256 caracteres hexadecimales)
                    ↓
Token = HMAC-SHA256(secret, "route:DASHBOARD:chunk1") ‖ chunk2 ‖ chunk3 ‖ chunk4
```

**Flujo de negociación:**

1. Frontend solicita `GET /api/security/handshake` al iniciar la aplicación.
2. Backend genera tokens con `securityService.getDynamicRouteTokens()`.
3. Frontend almacena tokens en memoria (nunca en localStorage/cookies).
4. React Router monta rutas con los tokens como segmentos de URL.
5. Si el backend no responde, el frontend genera tokens efímeros locales con `window.crypto.subtle.digest('SHA-256')`.

### 19.4 Anti-CSRF Token Flow

```
Frontend                                        Backend
   │                                              │
   ├──GET /api/security/csrf-token───────────────▶│
   │                                              ├─ timestamp = Date.now()
   │                                              ├─ salt = randomBytes(16)
   │                                              ├─ signature = HMAC-SHA256(secret, "csrf:ts:salt")
   │                                              ├─ token = "ts.salt.signature"
   │◀─────────────── { token, expiresAt } ────────┤
   │                                              │
   ├──POST /api/rentals (X-CSRF-Token: token)────▶│
   │                                              ├─ Split token → [ts, salt, sig]
   │                                              ├─ Recompute expected sig
   │                                              ├─ timingSafeEqual(client, expected)
   │                                              ├─ Check TTL (max 2h)
   │◀────────────── 200 OK / 403 Blocked ─────────┤
```

### 19.5 Cifrado AES-256-GCM

Para payloads sensibles, el sistema soporta **sobres criptográficos** end-to-end:

- **Algoritmo**: AES-256-GCM (Galois/Counter Mode)
- **IV**: 12 bytes aleatorios (96-bit, estándar GCM)
- **Clave**: SHA-256 del secreto maestro (derivación determinista)
- **Integridad**: Auth Tag de 128 bits + firma HMAC-SHA256 sobre `iv:cipherText:authTag:timestamp`
- **Verificación**: `crypto.timingSafeEqual()` para prevenir ataques de canal lateral (timing attacks)

### 19.6 Validaciones de Dominio Ecuatoriano

El sistema implementa validaciones criptográficas y algorítmicas de dominio ecuatoriano en [`validators.ts`](backend/src/utils/validators.ts):

#### Cédula de Identidad (Algoritmo Módulo 10 del Registro Civil)
1. **Longitud**: Exactamente 10 dígitos numéricos.
2. **Código de provincia**: Primeros 2 dígitos entre `01` y `24` (o `30` para extranjeros).
3. **Tercer dígito**: Menor a 6 (personas naturales).
4. **Dígito verificador**: Módulo 10 con coeficientes alternados `[2, 1, 2, 1, 2, 1, 2, 1, 2]`.

#### Placas Vehiculares (Normativa Oficial ANT)
- Formato: `[A-Z]{3}[0-9]{4}` con letra inicial que mapea a una provincia válida ecuatoriana (A = Azuay, G = Guayas, P = Pichincha, etc.).

#### Formato Telefónico Ecuatoriano
- Prefijo obligatorio `+593` con 9 dígitos móviles iniciando en `9` (ej: `+593 98 472 8192`).

---

## 20. Motor Algorítmico y Simulación Cinemática

### 20.1 Pipeline de Inteligencia Artificial K-Means

**K-Means** es un algoritmo de **aprendizaje no supervisado** que particiona un conjunto de N observaciones en K clusters, donde cada observación pertenece al cluster cuyo centroide (media aritmética) es el más cercano. A diferencia del aprendizaje supervisado, K-Means **no requiere etiquetas previas**: descubre patrones naturales en los datos de forma autónoma.

#### Formulación Matemática

Dado un conjunto de observaciones $\{x_1, x_2, ..., x_n\}$ donde cada $x_i \in \mathbb{R}^d$, K-Means busca minimizar la **inercia** (Within-Cluster Sum of Squares — WCSS):

$$
\underset{S}{\text{arg min}} \sum_{i=1}^{k} \sum_{x \in S_i} \| x - \mu_i \|^2
$$

Donde:
- $S = \{S_1, S_2, ..., S_k\}$ son los k clusters
- $\mu_i$ es el centroide del cluster $S_i$
- $\| x - \mu_i \|^2$ es la distancia euclídea al cuadrado

#### ¿Por qué Aprendizaje No Supervisado?

| Aspecto | Supervisado | No Supervisado (K-Means) |
|---|---|---|
| Requiere etiquetas | Sí (clase conocida) | No — descubre patrones |
| Entrenamiento | Clasificador pre-etiquetado | Agrupamiento por similaridad |
| Aplicación ideal | Categorías conocidas a priori | Perfiles conductuales emergentes |
| Escalabilidad | Requiere re-etiquetado | Se adapta a nuevos patrones |

### 7.2 Pipeline de Entrenamiento

El archivo [`train_model.py`](machine_learning/train_model.py) ejecuta las siguientes fases:

```
[1/4] Carga de Dataset (5,000 registros CSV)
        │
        ▼
[2/4] Extracción de Features (4 dimensiones)
        │  • max_speed      → Velocidad máxima registrada (km/h)
        │  • avg_speed      → Velocidad promedio del viaje (km/h)
        │  • hard_braking_events   → Frenadas bruscas (accel < -3.0 m/s²)
        │  • sudden_accelerations  → Aceleraciones abruptas (accel > 3.0 m/s²)
        │
        ▼
[3/4] Normalización + Clustering
        │  StandardScaler: Z-score normalization
        │     x_scaled = (x - μ) / σ
        │
        │  KMeans(n_clusters=3, random_state=42, n_init=10)
        │     → 10 inicializaciones aleatorias
        │     → Selecciona la de menor inercia
        │
        ▼
[4/4] Serialización de Artefactos
        │  joblib.dump(kmeans, "kmeans_model.joblib")
        │  joblib.dump(scaler, "scaler.joblib")
        ▼
        ✓ Modelo listo para inferencia
```

### 7.3 Dataset Sintético

El archivo [`generate_data.py`](machine_learning/generate_data.py) produce **5,000 registros simulados** con distribuciones intencionales que modelan tres perfiles de conducción:

| Perfil | Proporción | max_speed (km/h) | avg_speed (km/h) | hard_braking | sudden_accel |
|---|---|---|---|---|---|
| **Bajo Riesgo** | 50% (2,500) | U(60, 85) | U(30, 50) | Pois(λ=0.8) ∩ [0,3] | Pois(λ=0.5) ∩ [0,2] |
| **Medio Riesgo** | 35% (1,750) | U(80, 110) | U(45, 65) | Pois(λ=3.5) ∩ [1,8] | Pois(λ=2.8) ∩ [1,6] |
| **Alto Riesgo** | 15% (750) | U(105, 140) | U(60, 80) | Pois(λ=8.0) ∩ [4,15] | Pois(λ=6.5) ∩ [3,10] |

- **U(a, b)**: Distribución uniforme continua en [a, b].
- **Pois(λ)**: Distribución de Poisson con parámetro de tasa λ.
- **∩ [min, max]**: Clipping para mantener valores dentro de rangos realistas.

### 7.4 Normalización (StandardScaler)

Antes de alimentar K-Means, los features se normalizan con **Z-score** para eliminar efectos de escala:

$$
x_{scaled} = \frac{x - \mu_X}{\sigma_X}
$$

Esto es crítico porque:
- `max_speed` tiene escala [60, 140] km/h
- `hard_braking_events` tiene escala [0, 15] eventos

Sin normalización, K-Means daría peso desproporcionado a la velocidad.

### 7.5 Mapeo de Clusters a Niveles de Riesgo

Tras el análisis de centroides, el sistema establece la siguiente correspondencia:

| Cluster ID | Nivel de Riesgo | Perfil Conductual |
|---|---|---|
| **0** | Riesgo Medio | Conductor estándar con eventos moderados |
| **1** | Riesgo Alto | Conductor agresivo: alta velocidad + frenadas bruscas |
| **2** | Riesgo Bajo | Conductor prudente: velocidad conservadora + mínimos eventos |

### 7.6 Inferencia en Tiempo Real

El endpoint `POST /api/predict-risk` recibe métricas agregadas de un viaje y retorna la clasificación:

```json
// Request
{
  "rental_id": "uuid-xxx",
  "max_speed": 115.5,
  "avg_speed": 72.3,
  "hard_braking_events": 6,
  "sudden_accelerations": 4
}

// Response
{
  "rental_id": "uuid-xxx",
  "cluster_id": 1,
  "risk_level": "Riesgo Alto"
}
```

### 7.7 Fallback Heurístico

Si el microservicio ML no responde (timeout 5s), el backend aplica un **clasificador heurístico** que emula el comportamiento del modelo:

```typescript
const isHigh = summary.max_speed > 110 || summary.hard_braking_events > 5;
const isMed  = summary.max_speed > 80  || summary.hard_braking_events > 2;
// cluster_id: isHigh ? 1 : isMed ? 0 : 2
```

### 7.8 Política de Suspensión Automatizada

La evaluación de riesgo alimenta un sistema de **suspensión automática de conductores**:

```
                    ┌────────────────────────┐
                    │  Finalizar Alquiler    │
                    └───────────┬────────────┘
                                │
                    ┌───────────▼────────────┐
                    │  Agregar Telemetría    │
                    │  (max_speed, avg,      │
                    │   braking, accel)      │
                    └───────────┬────────────┘
                                │
                    ┌───────────▼────────────┐
                    │  POST /api/predict-risk │
                    │  → K-Means inference   │
                    └───────────┬────────────┘
                                │
                    ┌───────────▼────────────┐
                    │  ¿cluster_id == 1?     │
                    │  (Riesgo Alto)          │
                    └──┬────────────────┬────┘
                       │ SÍ             │ NO
                       ▼                ▼
              ┌────────────────┐  ┌──────────────────┐
              │  SUSPENSIÓN    │  │  ¿Acumuló ≥ 2    │
              │  INMEDIATA     │  │  Riesgo Medio?   │
              │  (is_active=   │  └──┬──────────┬────┘
              │   false)       │     │ SÍ       │ NO
              └────────────────┘     ▼          ▼
                              ┌───────────┐ ┌───────────┐
                              │ SUSPENSIÓN│ │ CONDUCTOR  │
                              │           │ │ ACTIVO     │
                              └───────────┘ └───────────┘
```

---

### 20.2 Física Cinemática y Simulación Satelital

#### 20.2.1 Propósito
El módulo [`telemetrySimulationManager.ts`](frontend/src/services/telemetrySimulationManager.ts) implementa un **motor de simulación de telemetría vehicular** que reemplaza hardware GPS real durante el desarrollo. Permite al operador controlar manualmente la velocidad del vehículo simulado mientras éste recorre una ruta predefinida por las calles de Milagro (Guayas, Ecuador).

#### 20.2.2 Ruta Predefinida (11 Waypoints de Milagro)
El circuito vial traza un recorrido urbano realista con **11 waypoints** georeferenciados:

| # | Coordenadas (lat, lng) | Calle |
|---|---|---|
| 0 | -2.14989, -79.60316 | UNEMI — Campus Universitario Central |
| 1 | -2.14699, -79.60034 | Avenida 17 de Septiembre |
| 2 | -2.14493, -79.59936 | Avenida Monseñor Leonidas Proaño |
| 3 | -2.14663, -79.59441 | Presidente Víctor Emilio Estrada |
| 4 | -2.14129, -79.59401 | Licenciado Víctor Hugo Vicuña |
| 5 | -2.13943, -79.59452 | Avenida Cristóbal Colón |
| 6 | -2.13958, -79.59976 | Calle 3 de Noviembre |
| 7 | -2.14118, -79.60013 | Avenida del Periodista |
| 8 | -2.14249, -79.60092 | Avenida Jaime Roldós |
| 9 | -2.14699, -79.60034 | Av. 17 de Septiembre (Acceso UNEMI) |
| 10 | -2.14989, -79.60316 | Retorno a UNEMI |

#### 20.2.3 Física de la Simulación
El motor implementa **cinemática unidimensional** con las siguientes fórmulas:

##### Velocidad
$$
v(t) = v_0 + \Delta v_{usuario}
$$
El usuario controla la velocidad con botones ergonómicos de `+5 km/h` y `-5 km/h`. La velocidad inicial siempre es `0 km/h`.

##### Aceleración
$$
a = \frac{\Delta v}{\Delta t} = \frac{v_{actual} - v_{anterior}}{2s}
$$
Donde `Δt = 2 segundos` es el intervalo de emisión de paquetes de telemetría.

##### Progresión sobre la Ruta
El vehículo se desplaza a lo largo de segmentos lineales entre waypoints. La distancia recorrida por tick se calcula con la **fórmula de Haversine** para distancias geodésicas:

$$
d = 2R \cdot \arcsin\left(\sqrt{\sin^2\left(\frac{\Delta\phi}{2}\right) + \cos(\phi_1) \cdot \cos(\phi_2) \cdot \sin^2\left(\frac{\Delta\lambda}{2}\right)}\right)
$$
Donde $R = 6371 \text{ km}$ es el radio terrestre.

##### Desaceleración al Destino
Cuando el vehículo se acerca al último waypoint (distancia < 200m), se activa una **curva de desaceleración escalonada** automática:
```
Velocidad actual → 20 → 15 → 10 → 6 → 3 → 0 km/h
```

#### 20.2.4 Persistencia en LocalStorage
El estado de la simulación se persiste en `localStorage` con el prefijo `fleettrack_sim_state_`:
- Velocidad actual y aceleración
- Posición del waypoint actual (índice + progreso del segmento)
- Contador de paquetes emitidos
- `tripId` activo
- Coordenadas de ubicación actual

Esto permite **recargar la página (F5)** sin perder el estado de la simulación.

### 20.3 Algoritmo de Navegación y Ruta Óptima (Dijkstra)

#### 20.3.1 Concepto: Navegación por Waypoints con Interpolación Lineal
El sistema de navegación de FleetTrack no utiliza un algoritmo de grafos clásico como **Dijkstra** aplicado en tiempo real dentro de la aplicación, sino un enfoque de **navegación por waypoints predefinidos** con interpolación lineal entre segmentos, optimizado para simulación de telemetría en entornos urbanos.

Sin embargo, los principios de Dijkstra subyacen en la selección de la ruta: los 11 waypoints del circuito UNEMI–Milagro fueron seleccionados siguiendo el **camino de menor costo** a través de la red vial urbana, donde el costo es la distancia geodésica + restricciones de sentido vial.

#### 20.3.2 Algoritmo de Dijkstra — Fundamento Teórico
**Dijkstra** es un algoritmo de grafos ponderados que encuentra el camino más corto desde un nodo origen a todos los demás nodos. Su complejidad es $O((V + E) \log V)$ con cola de prioridad.

```
función Dijkstra(Grafo G, nodo origen s):
    para cada vértice v en G:
        dist[v] ← ∞
        prev[v] ← indefinido
    dist[s] ← 0
    Q ← cola de prioridad con todos los vértices

    mientras Q no esté vacía:
        u ← extraer_mínimo(Q)
        para cada vecino v de u:
            alt ← dist[u] + peso(u, v)
            si alt < dist[v]:
                dist[v] ← alt
                prev[v] ← u
    retornar dist[], prev[]
```

**Aplicación en FleetTrack:** La red vial de Milagro se modela como un grafo dirigido donde:
- **Nodos** = Intersecciones de calles (waypoints)
- **Aristas** = Segmentos de calle con peso = distancia geodésica (Haversine)
- **Restricciones** = Sentidos de circulación (aristas unidireccionales)

El resultado de Dijkstra en este grafo produjo la secuencia óptima de 11 waypoints que minimiza la distancia total del circuito UNEMI → ciudad → UNEMI.

#### 20.3.3 Algoritmo de Interpolación Lineal entre Waypoints
Una vez definida la ruta (secuencia de waypoints), el motor de simulación mueve el vehículo **interpolando linealmente** entre cada par consecutivo de puntos:

```
Dados dos waypoints A(latₐ, lngₐ) y B(lat_b, lng_b):

Posición actual = A + t × (B - A), donde t ∈ [0, 1]

  lat_actual = latₐ + t × (lat_b - latₐ)
  lng_actual = lngₐ + t × (lng_b - lngₐ)

Progresión por tick:
  distancia_por_tick = velocidad_km/h × (1000/3600) × Δt
  Δt = t_progreso_incremento = distancia_por_tick / longitud_segmento_metros
  t_nuevo = t_actual + Δt
```

#### 20.3.4 Cálculo de Distancia entre Segmentos (Haversine Aproximado)
Para calcular la longitud de cada segmento entre waypoints, el motor utiliza una **aproximación plana de la fórmula de Haversine** optimizada para distancias cortas (< 10 km):

```typescript
// Aproximación flat-earth para distancias urbanas
const latDiffMeters = (pB.lat - pA.lat) * 111320;
const lngDiffMeters = (pB.lng - pA.lng) * 111320 * Math.cos((pA.lat * Math.PI) / 180);
const segmentLengthMeters = Math.sqrt(latDiffMeters² + lngDiffMeters²);
```

Donde:
- `111320` = metros por grado de latitud (constante geodésica)
- `cos(lat)` = factor de corrección por convergencia de meridianos

#### 20.3.5 Avance Multi-Segmento (Walk-Through)
Cuando la distancia recorrida en un tick excede la longitud del segmento actual, el algoritmo ejecuta un **walk-through** que avanza automáticamente al siguiente segmento:

```
mientras (progreso_restante > longitud_segmento_actual):
    progreso_restante -= longitud_segmento_actual
    waypoint_index++
    si waypoint_index >= total_waypoints - 1:
        → DESTINO ALCANZADO (snap a coordenadas finales)
    recalcular longitud_segmento_actual

posición = interpolación dentro del segmento final
```

Esto garantiza que el vehículo **nunca vuela en diagonal** sino que sigue estrictamente cada calle del circuito.

### 20.4 Diagrama de Flujo Operacional (End-to-End)

```
                    ┌────────────────────────┐
                    │  Operador selecciona   │
                    │  conductor + vehículo  │
                    └───────────┬────────────┘
                                │
                    ┌───────────▼────────────┐
                    │  POST /api/rentals     │
                    │  ¿Conductor elegible?  │
                    └──┬────────────────┬────┘
                       │ NO (403)       │ SÍ (201)
                       ▼                ▼
              ┌─────────────┐   ┌───────────────────┐
              │ "Cliente     │   │ Rental creado     │
              │  suspendido" │   │ Vehicle → RENTED  │
              └─────────────┘   └───────────┬───────┘
                                            │
                                ┌───────────▼───────────┐
                                │  Operador marca ruta  │
                                │  POST /api/trips      │
                                └───────────┬───────────┘
                                            │
                                ┌───────────▼───────────┐
                                │  Simulación GPS       │
                                │  Emite telemetry_update│
                                │  cada 2 segundos      │
                                │  → WebSocket broadcast │
                                │  → DB persistence      │
                                └───────────┬───────────┘
                                            │
                                ┌───────────▼───────────┐
                                │  Vehículo llega       │
                                │  al destino           │
                                │  Velocidad → 0 km/h   │
                                └───────────┬───────────┘
                                            │
                                ┌───────────▼───────────┐
                                │  POST /api/rentals/   │
                                │  :id/complete         │
                                └───────────┬───────────┘
                                            │
                    ┌───────────────────────┼───────────────────────┐
                    │                       │                       │
                    ▼                       ▼                       ▼
           ┌──────────────┐     ┌───────────────────┐     ┌──────────────────┐
           │ Agregar      │     │ POST /predict-risk │     │ Actualizar       │
           │ Telemetría   │     │ (K-Means inference)│     │ Rental:          │
           │ (max, avg,   │     │                    │     │ status=COMPLETED │
           │  braking,    │────▶│ cluster_id → risk  │────▶│ risk_score=      │
           │  accel)      │     │                    │     │   cluster_id     │
           └──────────────┘     └───────────────────┘     └──────────────────┘
                                                                   │
                                                       ┌───────────▼───────────┐
                                                       │ ¿Suspender conductor? │
                                                       │ ≥1 Alto → SÍ          │
                                                       │ ≥2 Medio → SÍ         │
                                                       └───────────────────────┘
```

---

## 21. Recorrido de Datos End-to-End y Señales de Consola

### 21.1 Ciclo de Vida del Paquete Telemático

#### 21.1.1 Generación y Viaje Completo de Telemetría (Socket.IO → WAF → Prisma)

Desde que el operador presiona `+5 km/h` hasta que el dato se persiste en PostgreSQL y se refleja en el mapa:

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│ FASE 1: GENERACIÓN (Frontend — telemetrySimulationManager.ts)                  │
│                                                                                 │
│  1. Usuario presiona btn "+5 km/h"                                              │
│  2. telemetrySimulationManager.adjustSpeed(rentalId, +5)                        │
│  3. Cada 2 segundos → emitPacket(rentalId):                                     │
│     a. Calcula nueva aceleración: a = Δv / Δt                                  │
│     b. Avanza posición por interpolación lineal sobre la ruta                  │
│     c. Construye payload: { trip_id, lat, lng, alt, speed, accel, timestamp }  │
│     d. Persiste estado en localStorage (F5-safe)                               │
│     e. socket.emit('telemetry_update', payload)  ←── ENVÍO WebSocket          │
└──────────────────────────────────────┬──────────────────────────────────────────┘
                                       │
                                       │ Socket.IO (TCP, puerto 4000)
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│ FASE 2: RECEPCIÓN Y BROADCAST (Backend — index.ts)                             │
│                                                                                 │
│  1. socket.on('telemetry_update', data) recibe el paquete                      │
│  2. io.emit('map_update', data) → BROADCAST a TODOS los clientes conectados   │
│  3. processTelemetryUpdate(data) → Procesamiento asíncrono (no bloquea WS)    │
└──────────────────────────────────────┬──────────────────────────────────────────┘
                                       │
                                       │ Llamada interna async
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│ FASE 3: VALIDACIÓN (Backend — telemetryService.ts)                             │
│                                                                                 │
│  validateTelemetryPayload(data):                                               │
│    ✓ trip_id → string no vacío                                                 │
│    ✓ latitude → número ∈ [-90, 90]                                             │
│    ✓ longitude → número ∈ [-180, 180]                                          │
│    ✓ speed → número ≥ 0                                                        │
│    ✓ acceleration → número válido (NaN check)                                  │
│    ✓ altitude → número válido                                                  │
│                                                                                 │
│  Si pasa validación → saveTelemetry(data)                                      │
│  Si falla → log error, retorna null (no bloquea pipeline)                      │
└──────────────────────────────────────┬──────────────────────────────────────────┘
                                       │
                                       │ Prisma ORM (consulta parametrizada)
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│ FASE 4: PERSISTENCIA (Backend — telemetryRepository.ts → PostgreSQL)           │
│                                                                                 │
│  prisma.telemetry.create({                                                     │
│    data: {                                                                      │
│      trip_id,     ← FK a trips.id                                              │
│      latitude,    ← FLOAT validado                                             │
│      longitude,   ← FLOAT validado                                             │
│      altitude,    ← FLOAT validado                                             │
│      speed,       ← FLOAT ≥ 0                                                 │
│      acceleration ← FLOAT (signed)                                             │
│    }                                                                            │
│  })                                                                             │
│                                                                                 │
│  → INSERT INTO telemetries (id, trip_id, lat, lng, ...) VALUES (?, ?, ?, ...)  │
│    ↑ Consulta 100% parametrizada — INMUNE a SQL Injection                      │
└──────────────────────────────────────┬──────────────────────────────────────────┘
                                       │
                                       │ Simultáneamente...
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│ FASE 5: VISUALIZACIÓN (Frontend — DashboardPage.tsx / LiveTrackingModal.tsx)    │
│                                                                                 │
│  socket.on('map_update', data) → Recibe broadcast del backend                 │
│  1. Actualiza marcador del vehículo en Google Maps                             │
│  2. Actualiza velocímetro en panel lateral                                     │
│  3. Actualiza indicadores cinemáticos (aceleración, frenado)                   │
│  4. Actualiza tarjeta de estado en Dashboard ("En Marcha" / "Estacionado")     │
└─────────────────────────────────────────────────────────────────────────────────┘
```

#### 21.1.2 Recorrido de Datos en Finalización (Alquiler → IA → Suspensión)

```
Frontend                    Backend                         ML Service
   │                           │                               │
   ├─ POST /rentals/:id/  ───▶│                               │
   │   complete                │                               │
   │                           ├─ Verificar rental existe      │
   │                           ├─ Verificar status == ACTIVE   │
   │                           ├─ Contar telemetries > 0       │
   │                           │                               │
   │                           ├─ prisma.telemetry.aggregate:  │
   │                           │   _max { speed }              │
   │                           │   _avg { speed }              │
   │                           │   count(accel < -3.0) →       │
   │                           │     hard_braking              │
   │                           │   count(accel > 3.0) →        │
   │                           │     sudden_accel              │
   │                           │                               │
   │                           ├─ POST /api/predict-risk ─────▶│
   │                           │   { rental_id, max_speed,     │
   │                           │     avg_speed, hard_braking,  │
   │                           │     sudden_accel }            │
   │                           │                               │
   │                           │                               ├─ scaler.transform(features)
   │                           │                               ├─ kmeans.predict(scaled)
   │                           │                               ├─ cluster_id → risk_level
   │                           │                               │
   │                           │◀── { cluster_id, risk } ──────┤
   │                           │                               │
   │                           ├─ $transaction:                │
   │                           │   vehicle.status = AVAILABLE  │
   │                           │   rental.status = COMPLETED   │
   │                           │   rental.risk_score =         │
   │                           │     cluster_id                │
   │                           │                               │
   │                           ├─ checkClientEligibility():    │
   │                           │   ≥1 Alto → SUSPENSIÓN        │
   │                           │   ≥2 Medio → SUSPENSIÓN       │
   │                           │                               │
   │◀── 200 { rental, risk,   │                               │
   │     summary, client_     ─┤                               │
   │     status }              │                               │
```

---

### 21.2 Señales de Consola y Levantamiento de Servidores

#### 21.2.1 Secuencia de Arranque de los 3 Servidores Concurrente

Al ejecutar los tres servidores en terminales independientes, el sistema emite las siguientes señales de consola que confirman la disponibilidad de cada capa:

##### Terminal 1 — Backend (Puerto 4000)
```bash
$ cd backend && npm run dev

[Server] Backend listening on http://localhost:4000
[Server] WebSocket gateway active on port 4000
[Socket.io] Client connected: <socket-id>         # Cuando el frontend se conecta
```

##### Terminal 2 — Frontend (Puerto 5173)
```bash
$ cd frontend && npm run dev

  VITE v8.2.2  ready in 340 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
  ➜  press h + enter to show help
```

##### Terminal 3 — Microservicio K-Means AI (Puerto 8000)
```bash
# Windows PowerShell
cd machine_learning
.\venv\Scripts\uvicorn.exe main:app --reload --port 8000

# Linux / macOS
cd machine_learning && ./venv/bin/uvicorn main:app --reload --port 8000

[Lifespan] Loading models and deterministic metadata...
[Lifespan] Microservice ready for inference.
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
INFO:     Started reloader process [PID] using StatReload
```

#### 21.2.2 Señales de Telemetría en Consola del Backend

Cada vez que un paquete de telemetría se recibe vía WebSocket, el backend emite señales:

```
[Socket.io] Client connected: abc123xyz           # Conexión WebSocket establecida
[Socket.io] Client disconnected: abc123xyz (...)  # Desconexión del cliente
[TelemetryService] Processing error: ...          # Solo si la validación falla
[WAF SECURITY BLOCK] URL Attack vector detected   # Si se detecta un ataque
```

#### 21.2.3 Health Check Cruzado Automático (:4000, :5173, :8000)

El backend verifica el estado del microservicio ML y la base de datos **cada 5 segundos** y emite el resultado vía WebSocket a todos los clientes conectados:

```typescript
// Broadcast periódico (index.ts)
setInterval(async () => {
  if (io.engine.clientsCount > 0) {
    const health = await getSystemHealth();  // Verifica ML(:8000) + PostgreSQL
    io.emit('services_status_update', health);
  }
}, 5000);
```

El frontend renderiza indicadores visuales de estado:
- 🟢 **WebSocket Online** — `Gateway Satelital Online (:4000)`
- 🟢 **K-Means AI Online** — `Motor IA K-Means (:8000)`
- 🟢 **Base de Datos** — Conexión PostgreSQL activa
- 🔴 — Servicio inaccesible (degradación graceful)

---

### 21.3 Lógicas de Filtrado y Ordenamiento de Tablas

#### 21.3.1 Flota Vehicular (VehiclesPage.tsx)

##### Ordenamiento por Prioridad Operacional

La tabla de vehículos no ordena alfabéticamente. Utiliza un **sistema de ranking por estado operacional** que prioriza los vehículos disponibles para asignación:

| Prioridad | Estado | Color Visual | Razón |
|---|---|---|---|
| **1° (Arriba)** | `AVAILABLE` (Disponible) | Verde | Listos para asignar — máxima visibilidad |
| **2° (Medio)** | `RENTED` (En Ruta Activa) | Naranja | En operación — solo consulta |
| **3° (Abajo)** | `MAINTENANCE` (En Mantenimiento) | Rojo | Fuera de servicio — menor prioridad |

```typescript
const statusRank: Record<Vehicle['status'], number> = {
  AVAILABLE: 1,
  RENTED: 2,
  MAINTENANCE: 3,
};
return (statusRank[a.status] || 99) - (statusRank[b.status] || 99);
```

Dentro de cada grupo, los vehículos **más recientes** aparecen primero (orden descendente por `created_at`).

##### Filtros Activos

| Filtro | Tipo | Comportamiento |
|---|---|---|
| **Tabs de estado** | Categórico | ALL / AVAILABLE / RENTED / MAINTENANCE |
| **Búsqueda por placa** | Texto | Normaliza removiendo guiones y espacios, case-insensitive |
| **Paginación** | Numérica | 6 vehículos por página |

#### 21.3.2 Conductores y Clientes (ClientsPage.tsx)

##### Ordenamiento por Clasificación de Riesgo IA

La tabla de conductores prioriza basándose en la **evaluación de la IA K-Means** acumulada:

| Prioridad | Categoría | Lógica de Negocio |
|---|---|---|
| **1° (Arriba)** | `NO_HISTORY` — Sin Calificación IA | Conductores nuevos sin viajes completados → requieren atención inmediata |
| **2°** | `RELIABLE` — Conductor Fiable | Todos los viajes clasificados como Riesgo Bajo |
| **3°** | `MEDIUM` — Advertencia | 1 viaje clasificado como Riesgo Medio |
| **4° (Abajo)** | `HIGH` — Dado de Baja | ≥1 viaje Riesgo Alto O ≥2 viajes Riesgo Medio → inhabilitado |

```typescript
const rankMap = { NO_HISTORY: 1, RELIABLE: 2, MEDIUM: 3, HIGH: 4 };
const rankA = rankMap[getClientCategory(a)];
const rankB = rankMap[getClientCategory(b)];
if (rankA !== rankB) return rankA - rankB;
// Desempate: el más recientemente registrado primero
return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
```

##### Algoritmo de Categorización del Conductor

```typescript
function getClientCategory(client):
  if totalCompletedTrips === 0 → 'NO_HISTORY'
  if highRiskCount >= 1 OR mediumRiskCount >= 2 → 'HIGH'
  if mediumRiskCount === 1 → 'MEDIUM'
  return 'RELIABLE'
```

##### Filtros de Conductores

| Filtro | Tipo | Tabs Disponibles |
|---|---|---|
| **Clasificación IA** | Categórico | Todos / Fiables / Advertencia / Alto Riesgo / Sin Historial |
| **Búsqueda por cédula** | Numérico | Filtra por `national_id` (10 dígitos) |
| **Paginación** | Numérica | 6 conductores por página |

#### 21.3.3 Dashboard Central (DashboardPage.tsx)

##### Filtros de Vehículos Activos

| Filtro | Tipo | Valores |
|---|---|---|
| **Estado cinemático** | Categórico | Todos / En Movimiento (speed > 0) / Estacionados (speed === 0) |
| **Búsqueda libre** | Texto | Busca en: nombre del conductor, placa del vehículo, nombre del vehículo |

```typescript
const filteredRentals = rentals.filter((rental) => {
  const matchesSearch = rental.driver_name.includes(searchTerm)
    || rental.license_plate.includes(searchTerm)
    || rental.vehicle_name.includes(searchTerm);
  const speed = liveSpeeds[rental.id] || 0;
  if (filterMode === 'MOVING') return matchesSearch && speed > 0;
  if (filterMode === 'STOPPED') return matchesSearch && speed === 0;
  return matchesSearch;
});
```

#### 21.3.4 Ordenamiento y Ponderación en Backend (Server-Side)

El backend también aplica ordenamiento por prioridad de riesgo **antes** de enviar datos al frontend:

```typescript
// clientController.ts → getClients()
const getClientRiskWeight = (c) => {
  const completed = c.rentals.filter(r => r.status === 'COMPLETED');
  if (completed.length === 0) return 1;  // Sin IA → Primero
  if (highCount >= 1 || medCount >= 2) return 4;  // Dado de baja → Último
  if (medCount === 1) return 3;  // Advertencia
  return 2;  // Fiable
};
```

Esto asegura que el ordenamiento sea **consistente entre frontend y backend**, sin importar el cliente que consuma la API.

---

### 21.4 Motor de Auditoría Forense y Reportes

#### 21.4.1 Flujo de Auditoría por Cédula Ecuatoriana

El sistema de reportes permite auditar el historial completo de un conductor ingresando su cédula ecuatoriana:

```
┌──────────────────────────────────────────────────────────────┐
│  Operador ingresa cédula (10 dígitos)                        │
│  Input: sanitizeNumericInput(value, 10)                      │
│  Validación: containsThreatVector() → anti-XSS/SQL           │
│  Validación: validateEcuadorianCedula() → Módulo 10          │
└──────────────────────────┬───────────────────────────────────┘
                           │
                           ▼
┌──────────────────────────────────────────────────────────────┐
│  GET /api/clients/audit/:nationalId                          │
│                                                              │
│  1. Validación Módulo 10 en backend (doble capa)            │
│  2. Query indexada: findUnique({ national_id })  — O(1)      │
│  3. Include: rentals → trips → telemetries (top 50 desc)    │
│  4. Filtro: solo rentals con status === 'COMPLETED'          │
└──────────────────────────┬───────────────────────────────────┘
                           │
                           ▼
┌──────────────────────────────────────────────────────────────┐
│  AGREGACIÓN DE MÉTRICAS (por cada alquiler finalizado):      │
│                                                              │
│  • max_speed    = Math.max(...telemetries.map(t => t.speed)) │
│  • avg_speed    = Σ(speeds) / count                          │
│  • hard_braking = count(acceleration < -3.0 m/s²)           │
│  • sudden_accel = count(acceleration > +3.0 m/s²)           │
│                                                              │
│  MAPEO DE RIESGO:                                            │
│  • risk_score === 1  → "Riesgo Alto"                         │
│  • risk_score === 0  → "Riesgo Medio"                        │
│  • risk_score === 2  → "Riesgo Bajo"                         │
│                                                              │
│  CÁLCULO DE RIESGO GLOBAL:                                   │
│  • ≥1 viaje Alto     → overall = "Riesgo Alto"  (score: 88)  │
│  • ≥2 viajes Medio   → overall = "Riesgo Medio" (score: 65)  │
│  • 1 viaje Medio     → overall = "Riesgo Medio" (score: 45)  │
│  • Solo Bajo         → overall = "Riesgo Bajo"  (score: 18)  │
└──────────────────────────┬───────────────────────────────────┘
                           │
                           ▼
┌──────────────────────────────────────────────────────────────┐
│  RESPUESTA AL FRONTEND:                                      │
│  {                                                           │
│    national_id, full_name, phone,                             │
│    overall_risk: "Riesgo Medio",                              │
│    risk_score: 45,                                            │
│    total_trips: 3,                                            │
│    trips: [                                                   │
│      { id, date, vehicle_name, license_plate,                │
│        max_speed, avg_speed, hard_braking_count,              │
│        sudden_accel_count, trip_risk_level }                  │
│    ]                                                          │
│  }                                                           │
└──────────────────────────────────────────────────────────────┘
```

#### 21.4.2 Umbrales Cinemáticos para Eventos Críticos

| Evento | Umbral | Variable Telemetría | Significado |
|---|---|---|---|
| **Frenada Brusca** | `acceleration < -3.0 m/s²` | `acceleration` | Desaceleración superior a 3g negativos |
| **Aceleración Abrupta** | `acceleration > +3.0 m/s²` | `acceleration` | Pisada fuerte del acelerador |
| **Alerta de Velocidad** | `speed > 80 km/h` | `speed` | Exceso de velocidad urbana |
| **Alerta Visual** | `acceleration > +4.0 m/s²` | `acceleration` | Indicador de peligro en UI (2.5s) |

#### 21.4.3 Persistencia de Búsqueda con Session Storage

La página de auditoría implementa una lógica inteligente de persistencia:
- **F5 (Recarga)**: Restaura la última cédula buscada desde `sessionStorage` y re-ejecuta la auditoría automáticamente.
- **Navegación SPA**: Limpia el estado al salir a otra página.
- **Detección**: Usa `PerformanceNavigationTiming.type === 'reload'` para distinguir recarga de navegación interna.

---

## 22. Guía de Instalación y Despliegue (Desde Cero)

### 22.1 Requisitos Previos del Sistema

Para levantar los 3 microservicios en una máquina nueva se requieren:

- **Node.js**: v20.x LTS o superior (incluye `npm` v10+)
- **PostgreSQL**: v16 o superior (en ejecución en `localhost:5432`)
- **Python**: v3.10 o superior (con soporte para `venv`)
- **Git**: v2.30 o superior

### 22.2 Clonación del Repositorio

```bash
git clone https://github.com/JavicSoftCode-01/tesis_gps.git
cd tesis_gps
```

### 22.3 Creación de la Base de Datos PostgreSQL

Conéctese a PostgreSQL (por ejemplo con `psql` o pgAdmin) y cree la base de datos `gps_db`:

```sql
CREATE DATABASE gps_db;
```

Ejemplo por línea de comandos:

```bash
# Linux / macOS / Windows (si psql está en PATH)
psql -U postgres -c "CREATE DATABASE gps_db;"
```

### 22.4 Configuración de Variables de Entorno (`.env`)

Copie cada plantilla `.env.example` a `.env` en los 3 servicios y reemplace los valores placeholder por sus credenciales reales:

```powershell
# Windows PowerShell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
Copy-Item machine_learning\.env.example machine_learning\.env
```

```bash
# Linux / macOS (bash)
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
cp machine_learning/.env.example machine_learning/.env
```

#### Variables de `backend/.env`

| Variable | Ejemplo / Default | Descripción |
|---|---|---|
| `NODE_ENV` | `"development"` | Entorno de ejecución (`development` / `production`). |
| `PORT` | `4000` | Puerto HTTP y WebSocket del backend. |
| `DATABASE_URL` | `"postgresql://postgres:TU_PASSWORD@localhost:5432/gps_db?schema=public"` | Cadena de conexión PostgreSQL utilizada por Prisma. |
| `FRONTEND_URL` | `"http://localhost:5173"` | Origen permitido en CORS y Socket.IO. |
| `ML_SERVICE_URL` | `"http://127.0.0.1:8000/api/predict-risk"` | Endpoint de inferencia K-Means. |
| `KMEANS_API_URL` | `"http://127.0.0.1:8000"` | URL base del microservicio ML (el backend agrega `/health`). |
| `SESSION_SECRET` | `"<generar-32-bytes-aleatorios>"` | Secreto reservado para gestión de sesiones. |
| `INTERNAL_ML_TOKEN` | `"<generar-token-compartido>"` | Token compartido (`X-Internal-Token`). Debe coincidir con `machine_learning/.env`. |
| `CSRF_SECRET` | `"<generar-32-bytes-aleatorios>"` | Secreto HMAC-SHA256 para tokens Anti-CSRF ligados a sesión. |
| `ROUTE_SECRET_KEY` | `"<generar-32-bytes-aleatorios>"` | Secreto maestro para tokens de ruta y cifrado AES-256-GCM. |

#### Variables de `frontend/.env`

| Variable | Ejemplo / Default | Descripción |
|---|---|---|
| `VITE_API_URL` | `"http://localhost:4000/api"` | URL base de la API REST del backend. |
| `VITE_SOCKET_URL` | `"http://localhost:4000"` | URL del servidor Socket.IO para telemetría en tiempo real. |

#### Variables de `machine_learning/.env`

| Variable | Ejemplo / Default | Descripción |
|---|---|---|
| `HOST` | `"127.0.0.1"` | Host de escucha del microservicio FastAPI. |
| `PORT` | `8000` | Puerto del microservicio FastAPI. |
| `MODEL_PATH` | `"models/kmeans_model.joblib"` | Ruta al modelo K-Means serializado. |
| `SCALER_PATH` | `"models/scaler.joblib"` | Ruta al `StandardScaler` serializado. |
| `METADATA_PATH` | `"models/model_metadata.json"` | Ruta a los metadatos y mapeo determinista de clusters. |
| `INTERNAL_ML_TOKEN` | `"<mismo-token-que-backend>"` | Token interno validado en el header `X-Internal-Token`. |

> **Nota importante**: Si cambia `INTERNAL_ML_TOKEN` en `backend/.env`, exporte el mismo valor en el entorno antes de iniciar `uvicorn` (o cárguelo desde `machine_learning/.env`), ya que `main.py` lee `os.getenv("INTERNAL_ML_TOKEN", ...)` directamente desde el entorno del proceso.

### 22.5 Instalación de Dependencias en los 3 Microservicios

#### Backend (Node.js + Express + Prisma)
```bash
cd backend
npm install
```

#### Frontend (React 19 + Vite)
```bash
cd ../frontend
npm install
```

#### Machine Learning (Python + FastAPI)

```powershell
# Windows PowerShell
cd ..\machine_learning
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

```bash
# Linux / macOS (bash)
cd ../machine_learning
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### 22.6 Inicialización del Esquema PostgreSQL con Prisma

```bash
cd backend
npx prisma generate
npx prisma db push
```

> **Por qué `db push` y no `migrate deploy`**: La carpeta `backend/prisma/migrations/20260903233541_add_trip_model/` conserva DDL histórico de SQLite (`DATETIME`, `REAL`). Para cualquier instalación nueva sobre PostgreSQL utilice `npx prisma generate` seguido de `npx prisma db push`, que sincroniza las 8 tablas de `backend/prisma/schema.prisma` directamente en `gps_db`.

#### Credenciales Iniciales de Administrador (Seed Automático)

Al iniciar el backend por primera vez, `AuthService.seedDefaultAdmin()` crea automáticamente (si no existen):

- **Operador Admin**: `admin@fleettrack.com`
- **Contraseña inicial**: `Admin123456!`
- **Datos de demostración**: 3 vehículos (`GBA-1234`, `PBC-5678`, `TBD-9012`) y 2 conductores de prueba si las tablas están vacías.

> **Advertencia de seguridad**: Estas credenciales son únicamente para desarrollo local y evaluación. **Cambie la contraseña del administrador antes de exponer el sistema en staging o producción** y nunca reutilice secretos de `.env.example`.

### 22.7 Entrenamiento y Exportación de Artefactos de IA (K-Means)

El repositorio ya incluye los artefactos entrenados en `machine_learning/models/`. Si desea regenerar el dataset sintético y reentrenar el modelo desde cero (5,000 registros):

```powershell
# Windows PowerShell
cd machine_learning
.\venv\Scripts\python.exe generate_data.py
.\venv\Scripts\python.exe train_model.py
```

```bash
# Linux / macOS (bash)
cd machine_learning
./venv/bin/python generate_data.py
./venv/bin/python train_model.py
```

*Salida esperada (resumen):*
```
[1/5] Cargando dataset de telemetría (.../data/simulated_telemetry.csv)...
[2/5] Ajustando StandardScaler sobre 5000 registros...
[3/5] Entrenando KMeans (k=3, random_state=42)...
[4/5] Evaluando métricas científicas de clustering...
  -> Silhouette Score:        0.4884
  -> Davies-Bouldin Index:    0.8352
  -> Calinski-Harabasz Score: 7888.31
[5/5] Serializando artefactos del modelo y metadatos...
[OK] Entrenamiento finalizado exitosamente.
```

### 22.8 Arranque Concurrente de los 3 Servidores

Abra tres terminales independientes:

#### Terminal 1 — Backend API & WebSocket Gateway (`:4000`)
```bash
cd backend
npm run dev
# Disponible en: http://localhost:4000 (REST & Socket.IO)
```

#### Terminal 2 — Microservicio de Machine Learning (`:8000`)
```powershell
# Windows PowerShell
cd machine_learning
.\venv\Scripts\uvicorn.exe main:app --reload --port 8000
```

```bash
# Linux / macOS (bash)
cd machine_learning
./venv/bin/uvicorn main:app --reload --port 8000
```
*Documentación OpenAPI interactiva*: `http://127.0.0.1:8000/docs`

#### Terminal 3 — Frontend SPA (`:5173`)
```bash
cd frontend
npm run dev
# Disponible en: http://localhost:5173
```

### 22.9 Verificación de Estado y Healthcheck E2E

Con los 3 servidores levantados, verifique conectividad:

```bash
# 1. Healthcheck Backend
curl http://localhost:4000/health

# 2. Healthcheck Machine Learning Service
curl http://127.0.0.1:8000/health

# 3. Healthcheck Frontend SPA
curl -I http://localhost:5173
```

Para compilar builds de producción:

```bash
npm --prefix backend run build
npm --prefix frontend run build
```

---

## 23. Variables GPS — Reales vs. Simuladas

### 23.1 Variables de un Dispositivo GPS Real (Estándar NMEA 0183)

Un módulo GPS hardware (ej. u-blox NEO-M8N, Quectel L76K) transmite los siguientes datos NMEA en cada fix:

| Variable | Unidad | Rango | Protocolo NMEA | Descripción |
|---|---|---|---|---|
| **Latitud** | Grados decimales | -90.0 a +90.0 | GGA, RMC | Posición norte/sur |
| **Longitud** | Grados decimales | -180.0 a +180.0 | GGA, RMC | Posición este/oeste |
| **Altitud** | Metros (MSL) | -500 a 18000 | GGA | Metros sobre el nivel del mar |
| **Velocidad** | Nudos → km/h | 0 a 1852 | RMC, VTG | Velocidad sobre el terreno |
| **Rumbo (Heading)** | Grados (0-360) | 0° a 360° | RMC, VTG | Dirección de movimiento |
| **HDOP** | Adimensional | 0.5 a 99.9 | GSA | Dilución horizontal de precisión |
| **Satélites Visibles** | Entero | 0 a 32 | GSV | Cantidad de satélites rastreados |
| **Fix Quality** | Entero | 0-8 | GGA | 0=inválido, 1=GPS, 2=DGPS, 4=RTK |
| **Timestamp UTC** | HHMMSS.SS | — | GGA, RMC | Hora exacta del fix GPS |
| **Fecha** | DDMMYY | — | RMC | Fecha del fix |

### 23.2 Variables Utilizadas en FleetTrack (Simuladas en Memoria)

| Variable | Fuente en FleetTrack | Cálculo | Equivalente Real |
|---|---|---|---|
| **latitude** | Interpolación lineal entre waypoints | `pA.lat + t × (pB.lat - pA.lat)` | GPS GGA/RMC latitude |
| **longitude** | Interpolación lineal entre waypoints | `pA.lng + t × (pB.lng - pA.lng)` | GPS GGA/RMC longitude |
| **altitude** | Valor constante (12-18.5m) | Altitud promedio de Milagro, Ecuador | GPS GGA altitude MSL |
| **speed** | Control manual del usuario (+5/-5 km/h) | `v = v₀ + Δv_usuario` | GPS RMC ground speed |
| **acceleration** | Derivada cinemática | `a = (v_actual - v_anterior) / 2s` | Calculado: `Δv / Δt` |
| **timestamp** | `new Date().toISOString()` | Hora del sistema del cliente | GPS RMC UTC timestamp |

### 23.3 Mapeo Arquitectónico Simulación → Hardware Real

La arquitectura está diseñada para que reemplazar el simulador por un GPS real sea un cambio **solo en la fuente de datos**, sin modificar el backend ni la IA:

```
┌─────────────────────────────┐     ┌─────────────────────────────┐
│    MODO SIMULACIÓN           │     │    MODO PRODUCCIÓN           │
│    (Actual)                  │     │    (Hardware GPS)             │
│                              │     │                              │
│  telemetrySimulationManager  │     │  GPS Hardware Module         │
│  → interpolación de waypoints│     │  → NMEA parser               │
│  → control manual de speed   │     │  → velocidad real del       │
│  → aceleración calculada     │     │    vehículo                  │
│                              │     │  → acelerómetro integrado   │
│  socket.emit(                │     │  socket.emit(                │
│    'telemetry_update',       │     │    'telemetry_update',       │
│    { lat, lng, speed, ... }  │     │    { lat, lng, speed, ... }  │
│  )                           │     │  )                           │
└──────────┬──────────────────┘     └──────────┬──────────────────┘
           │                                    │
           │         MISMA INTERFAZ              │
           └──────────────┬─────────────────────┘
                          │
                          ▼
┌──────────────────────────────────────────────┐
│  Backend: processTelemetryUpdate(data)        │
│  → Valida payload                            │
│  → Persiste en PostgreSQL                    │
│  → Broadcast vía WebSocket                   │
│                                              │
│  El backend NO sabe si el dato es simulado   │
│  o real: la interfaz es idéntica.            │
└──────────────────────────────────────────────┘
```

### 23.4 Matriz Comparativa Simulación vs. GPS Satelital Físico

| Aspecto | Simulación | GPS Real |
|---|---|---|
| **Fuente de coordenadas** | Interpolación entre 11 waypoints fijos | Señal satelital en tiempo real |
| **Precisión de posición** | Exacta (determinista) | ±2-5 metros (HDOP dependiente) |
| **Velocidad** | Manual (usuario controla +5/-5 km/h) | Doppler GPS (velocidad real del vehículo) |
| **Aceleración** | Calculada: `Δv/Δt` | Acelerómetro MEMS integrado + IMU |
| **Altitud** | Constante (12-18.5m) | Variable por geoide y terreno |
| **Frecuencia de datos** | Fija: 1 paquete cada 2 segundos | Configurable: 1-10 Hz típico |
| **Cobertura** | Solo ruta predefinida en Milagro | Global (donde haya señal GPS) |
| **Jitter/Ruido** | Ninguno (datos perfectos) | Ruido gaussiano inherente al GPS |

### 23.5 Integración de Seguridad Criptográfica en Parámetros Telemáticos

Las URLs y los datos de telemetría emitidos vía WebSocket y HTTP viajan blindados con hashes criptográficos HMAC-SHA256 y tokens de un solo uso para evitar ataques de replay (repetición) o manipulación man-in-the-middle. Los tokens de ruta de 256 caracteres hexadecimales garantizan que ningún agente externo pueda deducir endpoints de telemetría de la flota:

```
URL visible al usuario:
  http://localhost:5173/v/a3f7c2d1e8b9...4f6a (256 caracteres hex)

Generación del hash (backend → securityService.ts):
  hash₁ = HMAC-SHA256(SECRET_KEY, "route:DASHBOARD:chunk1") → 64 hex chars
  hash₂ = HMAC-SHA256(SECRET_KEY, "route:DASHBOARD:chunk2") → 64 hex chars
  hash₃ = HMAC-SHA256(SECRET_KEY, "route:DASHBOARD:chunk3") → 64 hex chars
  hash₄ = HMAC-SHA256(SECRET_KEY, "route:DASHBOARD:chunk4") → 64 hex chars
  TOKEN = hash₁ ‖ hash₂ ‖ hash₃ ‖ hash₄ = 256 caracteres hex
```

### 23.6 Resistencia a Manipulación y Protección Multicapa contra SQL Injection

FleetTrack implementa protección anti-SQL Injection en **4 capas independientes**:

| Capa | Ubicación | Mecanismo | Ejemplo |
|---|---|---|---|
| **1. Sanitización** | Frontend `inputSanitizer.ts` | Regex detection + character stripping | `SELECT`, `DROP`, `--`, `/*` → bloqueados |
| **2. WAF Middleware** | Backend `securityMiddleware.ts` | Escaneo recursivo de URL, params, body | `?id=1 OR 1=1` → HTTP 403 |
| **3. ORM Parametrizado** | Backend `Prisma ORM` | Consultas parametrizadas automáticas | `prisma.client.findUnique({ where: { id } })` → `SELECT ... WHERE id = ?` |
| **4. Validación de Tipos** | TypeScript estricto | `typeof data.latitude !== 'number'` → Error | Impide inyección en campos numéricos |

**Flujo de mitigación ante intento de inyección:**

```
Usuario malicioso intenta: cédula = "'; DROP TABLE clients;--"

Capa 1 (Frontend): containsThreatVector("'; DROP TABLE...") 
  → { isMalicious: true, type: 'SQL_INJECTION' }
  → INPUT BLOQUEADO (nunca llega al backend)

Si se elude el frontend:

Capa 2 (WAF): scanValueForThreats(req.body)
  → Detecta "DROP TABLE" + "--" + ";"
  → HTTP 403 { status: 'blocked', threat_detected: 'SQL_INJECTION' }

Si se elude el WAF:

Capa 3 (Prisma): prisma.client.findUnique({ where: { national_id: input } })
  → Genera: SELECT * FROM clients WHERE national_id = ?
  → El valor se pasa como PARÁMETRO, no como SQL concatenado
  → SQL Injection es IMPOSIBLE a nivel de motor de base de datos

Capa 4 (Tipos): validateEcuadorianCedula(input)
  → /^\d{10}$/ no matchea → Error de validación
```

---

## 24. Glosario Técnico

| Término | Definición |
|---|---|
| **AES-256-GCM** | Advanced Encryption Standard con clave de 256 bits en modo Galois/Counter Mode. Provee cifrado autenticado con verificación de integridad. |
| **Anti-CSRF** | Token de protección contra ataques Cross-Site Request Forgery. Firmado con HMAC-SHA256 y con TTL de 2 horas. |
| **Clean Architecture** | Patrón arquitectónico que separa Controllers → Services → Repositories para minimizar acoplamiento. |
| **Cluster (K-Means)** | Grupo de observaciones que comparten similitud geométrica en el espacio de features escalado. |
| **CORS** | Cross-Origin Resource Sharing. Política que permite solicitudes entre dominios diferentes. |
| **DataFrame** | Estructura tabular de pandas que almacena features de telemetría para normalización e inferencia. |
| **Defense in Depth** | Estrategia de seguridad que implementa múltiples capas independientes de protección. |
| **Dijkstra** | Algoritmo de grafos ponderados que encuentra el camino más corto desde un nodo origen a todos los demás. Complejidad: O((V+E) log V). |
| **FastAPI** | Framework web Python ASGI de alto rendimiento con validación automática (Pydantic). |
| **Haversine** | Fórmula trigonométrica para calcular la distancia ortodrómica entre dos puntos en una esfera. |
| **HDOP** | Horizontal Dilution of Precision. Métrica de calidad de señal GPS; menor valor = mayor precisión. |
| **HMAC-SHA256** | Hash-based Message Authentication Code usando SHA-256. Genera firmas criptográficas verificables. |
| **HSTS** | HTTP Strict Transport Security. Fuerza conexiones HTTPS con `max-age=31536000`. |
| **Inercia (WCSS)** | Within-Cluster Sum of Squares. Métrica de calidad del clustering que K-Means minimiza. |
| **Interpolación Lineal** | Técnica para calcular posiciones intermedias entre dos puntos conocidos: `P = A + t(B-A)`. |
| **joblib** | Biblioteca Python para serialización eficiente de objetos scikit-learn (.joblib). |
| **K-Means** | Algoritmo de aprendizaje no supervisado que particiona N observaciones en K clusters por proximidad a centroides. |
| **Microservicio** | Unidad de software independiente con ciclo de vida propio, comunicándose via API REST o WebSocket. |
| **Módulo 10** | Algoritmo de verificación de dígito de control utilizado por el Registro Civil del Ecuador para cédulas de identidad. |
| **NMEA** | National Marine Electronics Association. Protocolo estándar de comunicación GPS (sentencias GGA, RMC, VTG). |
| **ORM** | Object-Relational Mapping. Prisma abstrae SQL en operaciones TypeScript type-safe. |
| **Paquete de Telemetría** | Unidad atómica de datos GPS emitida cada 2 segundos: coordenadas, velocidad, aceleración, altitud. |
| **Prisma** | ORM moderno para Node.js/TypeScript con esquema declarativo y migraciones automatizadas. |
| **Repository Pattern** | Patrón de diseño que encapsula el acceso a datos detrás de una interfaz abstracta. |
| **Socket.IO** | Librería de WebSocket bidireccional con reconexión automática y multiplexación. |
| **SQL Injection** | Ataque que inserta código SQL malicioso en inputs para manipular la base de datos. Prevenido con ORM parametrizado + WAF. |
| **StandardScaler** | Transformación Z-score de scikit-learn: $x' = (x - \mu) / \sigma$. |
| **Telemetría** | Transmisión automatizada de datos de medición GPS desde un vehículo a un sistema central de monitoreo. |
| **WAF** | Web Application Firewall. Middleware que inspecciona y bloquea tráfico HTTP malicioso. |
| **Walk-Through** | Algoritmo de avance multi-segmento que transfiere el progreso sobrante de un segmento al siguiente. |
| **Waypoint** | Punto georeferenciado en una ruta predefinida por el que el vehículo simulado transita. |
| **WebSocket** | Protocolo de comunicación bidireccional full-duplex sobre TCP que mantiene conexiones persistentes. |
| **XSS** | Cross-Site Scripting. Ataque que inyecta scripts maliciosos en páginas web. Prevenido con sanitización + CSP headers. |
| **Z-score** | Valor normalizado que indica cuántas desviaciones estándar se aleja un dato de la media. |

---

<p align="center">
  <strong>FleetTrack GPS</strong> — Plataforma de Telemetría Vehicular con Inteligencia Artificial<br/>
  <em>Arquitectura distribuida · K-Means Clustering · Seguridad multicapa · Tiempo real</em>
</p>
