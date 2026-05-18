import { describe, it, expect } from 'vitest';
import {
  CreateEstablishmentRequest, CreateProductRequest, PauseRequest,
  BoostRequest, SetHoursRequest, RejectRequest
} from '../src/catalog.js';

describe('catalog DTOs', () => {
  it('CreateEstablishmentRequest requires a non-empty name', () => {
    expect(CreateEstablishmentRequest.safeParse({ name: 'Loja' }).success).toBe(true);
    expect(CreateEstablishmentRequest.safeParse({ name: '' }).success).toBe(false);
  });
  it('CreateProductRequest requires non-negative integer priceCents', () => {
    expect(CreateProductRequest.safeParse({ name: 'X', priceCents: 1000 }).success).toBe(true);
    expect(CreateProductRequest.safeParse({ name: 'X', priceCents: -1 }).success).toBe(false);
    expect(CreateProductRequest.safeParse({ name: 'X', priceCents: 1.5 }).success).toBe(false);
  });
  it('PauseRequest only accepts 15/30/60', () => {
    expect(PauseRequest.safeParse({ minutes: 30 }).success).toBe(true);
    expect(PauseRequest.safeParse({ minutes: 45 }).success).toBe(false);
  });
  it('BoostRequest only accepts bronze/prata/ouro', () => {
    expect(BoostRequest.safeParse({ plan: 'ouro' }).success).toBe(true);
    expect(BoostRequest.safeParse({ plan: 'diamond' }).success).toBe(false);
  });
  it('SetHoursRequest validates weekday keys and HH:MM', () => {
    expect(SetHoursRequest.safeParse({ hours: { '7': [{ open: '09:00', close: '13:00' }] } }).success).toBe(true);
    expect(SetHoursRequest.safeParse({ hours: { '7': [{ open: '9:0', close: '13:00' }] } }).success).toBe(false);
  });
  it('RejectRequest requires a reason', () => {
    expect(RejectRequest.safeParse({ reason: 'incompleto' }).success).toBe(true);
    expect(RejectRequest.safeParse({ reason: '' }).success).toBe(false);
  });
});
