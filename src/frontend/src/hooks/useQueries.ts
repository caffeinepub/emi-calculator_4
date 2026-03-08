import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Calculation } from "../backend.d.ts";
import { useActor } from "./useActor";

export function useGetCalculations() {
  const { actor, isFetching } = useActor();
  return useQuery<Calculation[]>({
    queryKey: ["calculations"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getCalculationsByLoanAmount();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useSaveCalculation() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: {
      loanAmount: number;
      annualInterestRate: number;
      tenureMonths: bigint;
      emi: number;
      totalInterest: number;
      totalPayment: number;
    }) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.saveCalculation(
        params.loanAmount,
        params.annualInterestRate,
        params.tenureMonths,
        params.emi,
        params.totalInterest,
        params.totalPayment,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["calculations"] });
    },
  });
}
