ALTER TABLE Transactions DROP CONSTRAINT FK_Transactions_BucketId_Buckets_Id;
ALTER TABLE Transactions DROP CONSTRAINT DF_Transactions_Direction;
ALTER TABLE Transactions DROP CONSTRAINT DF_Transactions_Operation;
ALTER TABLE Transactions DROP COLUMN Direction;
ALTER TABLE Transactions DROP COLUMN Operation;
ALTER TABLE Transactions DROP COLUMN BucketId;

ALTER TABLE Categories DROP CONSTRAINT FK_Categories_BucketId_Buckets_Id;
ALTER TABLE Categories DROP COLUMN BucketId;

DROP TABLE Buckets;
