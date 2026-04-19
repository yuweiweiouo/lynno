import { createRecord, deleteRecord, listRecords, requestJson, updateRecord } from "@/api/client";
import type {
  ChequePayload,
  ChequeRecord,
  ContractPayload,
  ContractRecord,
  SalesOrderPayload,
  SalesOrderRecord
} from "@/typings/business/vip";

export function listCheques() {
  return listRecords<ChequeRecord>("cheque", "-created");
}

export function createCheque(payload: ChequePayload) {
  return createRecord<ChequeRecord>("cheque", payload);
}

export function getCheque(id: string) {
  return requestJson<ChequeRecord>(`/api/collections/cheque/records/${id}`);
}

export function updateCheque(id: string, payload: ChequePayload) {
  return updateRecord<ChequeRecord>("cheque", id, payload);
}

export function deleteCheque(id: string) {
  return deleteRecord("cheque", id);
}

export function listSalesOrders() {
  return listRecords<SalesOrderRecord>("sales_order", "-created");
}

export function createSalesOrder(payload: SalesOrderPayload) {
  return createRecord<SalesOrderRecord>("sales_order", payload);
}

export function getSalesOrder(id: string) {
  return requestJson<SalesOrderRecord>(`/api/collections/sales_order/records/${id}`);
}

export function updateSalesOrder(id: string, payload: SalesOrderPayload) {
  return updateRecord<SalesOrderRecord>("sales_order", id, payload);
}

export function deleteSalesOrder(id: string) {
  return deleteRecord("sales_order", id);
}

export function listContracts() {
  return listRecords<ContractRecord>("contract", "-created");
}

export function createContract(payload: ContractPayload) {
  return createRecord<ContractRecord>("contract", payload);
}

export function getContract(id: string) {
  return requestJson<ContractRecord>(`/api/collections/contract/records/${id}`);
}

export function updateContract(id: string, payload: ContractPayload) {
  return updateRecord<ContractRecord>("contract", id, payload);
}

export function deleteContract(id: string) {
  return deleteRecord("contract", id);
}
