CREATE TABLE Buckets (
    Id BIGINT IDENTITY(1,1) NOT NULL,
    OwnerId BIGINT NOT NULL,
    Active BIT NOT NULL CONSTRAINT DF_Buckets_Active DEFAULT 1,
    Deleted BIT NOT NULL CONSTRAINT DF_Buckets_Deleted DEFAULT 0,
    CreatedAt DATETIME2 NOT NULL CONSTRAINT DF_Buckets_CreatedAt DEFAULT SYSUTCDATETIME(),
    LastModifiedAt DATETIME2 NULL,
    LastModifiedBy BIGINT NULL,
    Kind SMALLINT NOT NULL,
    Nickname VARCHAR(60) NOT NULL,
    Balance NUMERIC(12, 4) NOT NULL CONSTRAINT DF_Buckets_Balance DEFAULT 0,
    Goal NUMERIC(12, 4) NULL,
    CardBrand VARCHAR(30) NULL,
    CardLast4 CHAR(4) NULL,
    CardExpiry CHAR(5) NULL,
    CardType SMALLINT NULL,
    CONSTRAINT PK_Buckets_Id PRIMARY KEY (Id),
    CONSTRAINT FK_Buckets_OwnerId_Users_Id FOREIGN KEY (OwnerId) REFERENCES Users(Id),
    CONSTRAINT FK_Buckets_LastModifiedBy_Users_Id FOREIGN KEY (LastModifiedBy) REFERENCES Users(Id),
    CONSTRAINT CK_Buckets_Kind CHECK (Kind IN (1, 2, 3)),
    CONSTRAINT CK_Buckets_CardLast4 CHECK (CardLast4 IS NULL OR CardLast4 LIKE '[0-9][0-9][0-9][0-9]')
);

ALTER TABLE Categories ADD BucketId BIGINT NULL;
ALTER TABLE Categories ADD CONSTRAINT FK_Categories_BucketId_Buckets_Id FOREIGN KEY (BucketId) REFERENCES Buckets(Id) ON DELETE SET NULL;

ALTER TABLE Transactions ADD BucketId BIGINT NULL;
ALTER TABLE Transactions ADD Operation SMALLINT NOT NULL CONSTRAINT DF_Transactions_Operation DEFAULT 1;
ALTER TABLE Transactions ADD Direction SMALLINT NOT NULL CONSTRAINT DF_Transactions_Direction DEFAULT 2;
ALTER TABLE Transactions ADD CONSTRAINT FK_Transactions_BucketId_Buckets_Id FOREIGN KEY (BucketId) REFERENCES Buckets(Id);
