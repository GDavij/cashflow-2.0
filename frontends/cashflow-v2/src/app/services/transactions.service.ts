import { Injectable } from '@angular/core';
import { BaseHttpService } from '../abstractions/baseHttp.service';
import { HttpClient } from '@angular/common/http';
import { CacheService } from './cache.service';
import { TransactionType } from '../models/financial-distribution/transaction';

@Injectable({
  providedIn: 'root'
})
export class TransactionsService extends BaseHttpService {

  constructor(
    httpClient: HttpClient,
    private readonly _cacheService: CacheService) {
    super(httpClient, "transactions");
   }

   public listTypes() {
    return this._cacheService.getOrResolveTo(() => super.get<TransactionType[]>('types'), "transaction-types");
   }
}
