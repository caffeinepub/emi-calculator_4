import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface Calculation {
    emi: number;
    loanAmount: number;
    totalInterest: number;
    annualInterestRate: number;
    tenureMonths: bigint;
    totalPayment: number;
}
export interface backendInterface {
    getCalculationsByLoanAmount(): Promise<Array<Calculation>>;
    saveCalculation(loanAmount: number, annualInterestRate: number, tenureMonths: bigint, emi: number, totalInterest: number, totalPayment: number): Promise<void>;
}
