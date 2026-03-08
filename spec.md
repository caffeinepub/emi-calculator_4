# EMI Calculator

## Current State
New project. No existing code.

## Requested Changes (Diff)

### Add
- EMI Calculator with loan amount, interest rate, and loan tenure inputs
- Real-time EMI calculation using standard formula
- Breakdown summary: monthly EMI, total interest payable, total payment
- Amortization schedule table showing month-by-month principal and interest split
- Clean, minimalist single-page UI

### Modify
- N/A

### Remove
- N/A

## Implementation Plan

### Backend
- Store and retrieve EMI calculation history (optional persistence)
- No complex backend logic needed; EMI formula is computed on frontend

### Frontend
- Single-page layout with a centered card
- Three inputs: Loan Amount, Annual Interest Rate (%), Loan Tenure (months or years toggle)
- Real-time calculation on input change
- Result section: Monthly EMI (highlighted), Total Interest, Total Amount
- Amortization table toggled open/closed
- Responsive, minimal design with subtle visual hierarchy
