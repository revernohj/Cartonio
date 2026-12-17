# AI Log

## Activity 1: Web Essentials & ES6+

Built the initial Cartonio fleet-browsing experience for Mati City with semantic HTML5, responsive CSS, and vanilla JavaScript. Added the Cartonio navigation, local-travel hero, category filters for Motorcycle, Bao-Bao, E-Bike, and Four-Wheels, and a fleet area populated dynamically from a mock vehicle array. Vehicle cards show type, capacity, availability, and PHP daily rates. Each card has a Self-Drive / With Driver toggle that adds the vehicle's daily driver fee and updates its displayed rate. Used ES6+ features including `const`/`let`, arrow functions, template literals, destructuring, spread syntax, array methods, and default parameters.

## Activity 2: Client-Side Logic, Validation & Intl Formatting

Added a rental estimator with vehicle, renter name, start/end date, and With Driver inputs. Kept rental-day, daily-rate, estimate, and input-validation logic in pure functions separate from DOM and event handling. Validation checks the trimmed renter name, selected and available vehicle, valid dates, past start dates, and end dates before showing an itemized estimate or friendly inline errors. Added `Intl.NumberFormat` for PHP currency and `Intl.DateTimeFormat` for `en-PH` dates. The estimator calculates base and driver daily rates, daily total, and estimated grand total; no alerts, backend, or database were used for this activity.

## Activity 3: MVC Design

Refactored Cartonio into a front-end MVC structure. The rental model now owns the fleet, active category, per-card driver state, and pure calculation/validation helpers. The rental view owns DOM access, accessible rendering, and `en-PH` PHP/date formatting. The rental controller connects DOM events to model updates and view rendering. Added an HTML-only rental estimator and preserved the existing fleet filtering and card driver-toggle behavior. No backend or database was introduced.

## Activity 4: Code Review and Clean-Up

Reviewed and cleaned the MVC implementation without changing core Cartonio features. Removed the remaining stale Activity 3 reference, reduced view/controller coupling, moved display-rate preparation into the controller, and made estimator validation clear stale errors/results consistently. Refined estimator focus styles and retained existing responsive, currency, date, filter, driver-toggle, and accessibility behavior.

## Activity 5: Backend & REST API Integration

Added an Express server that serves the Cartonio front-end and provides `/api/vehicles`, `/api/estimates`, and in-memory `/api/bookings` endpoints. Fleet and estimate requests now pass through the frontend Model using `fetch()` and `async/await`. The front-end retains cached fleet fallback data if the API is unavailable and includes loading/error states. Server-side validation returns clear 400 and 404 responses. No database or backend framework beyond Express was introduced.

## Activity 6 Update: Role-Based Dashboards

Separated signed-in renter and staff dashboards. Renters can browse and estimate local rides, request bookings, and view their own requests; staff can review all bookings, persist approved/rejected/status changes, and manage vehicle availability. Added server-side staff authorization for management APIs, normalized legacy customer logins to the renter role, and migrated SQLite booking status constraints to support the new statuses.
