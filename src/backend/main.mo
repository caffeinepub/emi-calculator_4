import List "mo:core/List";
import Order "mo:core/Order";

actor {
  type Calculation = {
    loanAmount : Float;
    annualInterestRate : Float;
    tenureMonths : Nat;
    emi : Float;
    totalInterest : Float;
    totalPayment : Float;
  };

  module Calculation {
    public func compareByLoanAmount(calc1 : Calculation, calc2 : Calculation) : Order.Order {
      Float.compare(calc1.loanAmount, calc2.loanAmount);
    };
  };

  let calculations = List.empty<Calculation>();

  public func saveCalculation(loanAmount : Float, annualInterestRate : Float, tenureMonths : Nat, emi : Float, totalInterest : Float, totalPayment : Float) : async () {
    let calculation : Calculation = {
      loanAmount;
      annualInterestRate;
      tenureMonths;
      emi;
      totalInterest;
      totalPayment;
    };
    calculations.add(calculation);
  };

  public query func getCalculationsByLoanAmount() : async [Calculation] {
    calculations.toArray().sort(Calculation.compareByLoanAmount);
  };
};
