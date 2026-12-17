# AI Log

## Activity 3: MVC Design

Refactored Cartonio into a front-end MVC structure. The rental model now owns the fleet, active category, per-card driver state, and pure calculation/validation helpers. The rental view owns DOM access, accessible rendering, and `en-PH` PHP/date formatting. The rental controller connects DOM events to model updates and view rendering. Added an HTML-only rental estimator and preserved the existing fleet filtering and card driver-toggle behavior. No backend or database was introduced.

## Activity 4: Code Review and Clean-Up

Reviewed and cleaned the MVC implementation without changing core Cartonio features. Removed the remaining stale Activity 3 reference, reduced view/controller coupling, moved display-rate preparation into the controller, and made estimator validation clear stale errors/results consistently. Refined estimator focus styles and retained existing responsive, currency, date, filter, driver-toggle, and accessibility behavior.

## Activity 5: Backend & REST API Integration

Added an Express server that serves the Cartonio front-end and provides `/api/vehicles`, `/api/estimates`, and in-memory `/api/bookings` endpoints. Fleet and estimate requests now pass through the frontend Model using `fetch()` and `async/await`. The front-end retains cached fleet fallback data if the API is unavailable and includes loading/error states. Server-side validation returns clear 400 and 404 responses. No database or backend framework beyond Express was introduced.

## Activity 6 Update: Role-Based Dashboards

Separated signed-in renter and staff dashboards. Renters can browse and estimate local rides, request bookings, and view their own requests; staff can review all bookings, persist approved/rejected/status changes, and manage vehicle availability. Added server-side staff authorization for management APIs, normalized legacy customer logins to the renter role, and migrated SQLite booking status constraints to support the new statuses.
