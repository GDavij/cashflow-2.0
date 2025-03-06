import { Subject } from "rxjs";

export interface CacheResult<T> {
    subject: Subject<T>;
    cancelSubscription: () => void;
}