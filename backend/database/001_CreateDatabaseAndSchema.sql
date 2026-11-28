IF DB_ID(N'FreshfoldLaundry') IS NULL
BEGIN
    CREATE DATABASE [FreshfoldLaundry];
END;
GO

USE [FreshfoldLaundry];
GO

IF OBJECT_ID(N'dbo.Branches', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Branches
    (
        Id nvarchar(50) NOT NULL CONSTRAINT PK_Branches PRIMARY KEY,
        Name nvarchar(100) NOT NULL,
        Location nvarchar(200) NOT NULL,
        IsActive bit NOT NULL CONSTRAINT DF_Branches_IsActive DEFAULT (1)
    );
END;
GO

IF OBJECT_ID(N'dbo.Customers', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Customers
    (
        Id uniqueidentifier NOT NULL CONSTRAINT PK_Customers PRIMARY KEY
            CONSTRAINT DF_Customers_Id DEFAULT (NEWSEQUENTIALID()),
        Name nvarchar(150) NOT NULL,
        Phone nvarchar(32) NOT NULL,
        Email nvarchar(254) NULL,
        CreatedAt datetimeoffset(7) NOT NULL CONSTRAINT DF_Customers_CreatedAt DEFAULT (SYSUTCDATETIME())
    );

    CREATE INDEX IX_Customers_Phone ON dbo.Customers (Phone);
    CREATE INDEX IX_Customers_Name ON dbo.Customers (Name);
END;
GO

IF OBJECT_ID(N'dbo.Orders', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Orders
    (
        Id uniqueidentifier NOT NULL CONSTRAINT PK_Orders PRIMARY KEY
            CONSTRAINT DF_Orders_Id DEFAULT (NEWSEQUENTIALID()),
        OrderNumberValue bigint IDENTITY(2049, 1) NOT NULL,
        CustomerId uniqueidentifier NOT NULL,
        BranchId nvarchar(50) NOT NULL,
        Service nvarchar(50) NOT NULL,
        Items int NOT NULL,
        Total decimal(12, 2) NOT NULL,
        PaidTotal decimal(12, 2) NOT NULL CONSTRAINT DF_Orders_PaidTotal DEFAULT (0),
        PaymentMethod nvarchar(12) NOT NULL,
        FulfillmentMethod nvarchar(24) NOT NULL,
        DeliveryAddress nvarchar(400) NULL,
        Status nvarchar(20) NOT NULL CONSTRAINT DF_Orders_Status DEFAULT (N'Received'),
        ReceivedAt datetimeoffset(7) NOT NULL CONSTRAINT DF_Orders_ReceivedAt DEFAULT (SYSUTCDATETIME()),
        DueAt datetimeoffset(7) NOT NULL,
        CompletedAt datetimeoffset(7) NULL,
        RowVersion rowversion NOT NULL,
        CONSTRAINT UQ_Orders_OrderNumberValue UNIQUE (OrderNumberValue),
        CONSTRAINT FK_Orders_Customers FOREIGN KEY (CustomerId)
            REFERENCES dbo.Customers (Id),
        CONSTRAINT FK_Orders_Branches FOREIGN KEY (BranchId)
            REFERENCES dbo.Branches (Id),
        CONSTRAINT CK_Orders_Items CHECK (Items > 0),
        CONSTRAINT CK_Orders_Total CHECK (Total > 0),
        CONSTRAINT CK_Orders_PaidTotal CHECK (PaidTotal >= 0 AND PaidTotal <= Total),
        CONSTRAINT CK_Orders_Status CHECK (Status IN (N'Received', N'In progress', N'Ready', N'Completed', N'Overdue')),
        CONSTRAINT CK_Orders_PaymentMethod CHECK (PaymentMethod IN (N'Cash', N'Card', N'UPI', N'Online')),
        CONSTRAINT CK_Orders_FulfillmentMethod CHECK (FulfillmentMethod IN (N'Store drop-off', N'Pickup & delivery')),
        CONSTRAINT CK_Orders_DeliveryAddress CHECK
            (FulfillmentMethod <> N'Pickup & delivery' OR NULLIF(LTRIM(RTRIM(DeliveryAddress)), N'') IS NOT NULL)
    );

    CREATE INDEX IX_Orders_BranchId_ReceivedAt ON dbo.Orders (BranchId, ReceivedAt DESC);
    CREATE INDEX IX_Orders_CustomerId_ReceivedAt ON dbo.Orders (CustomerId, ReceivedAt DESC);
    CREATE INDEX IX_Orders_Status_DueAt ON dbo.Orders (Status, DueAt);
END;
GO

IF OBJECT_ID(N'dbo.OrderPayments', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.OrderPayments
    (
        Id uniqueidentifier NOT NULL CONSTRAINT PK_OrderPayments PRIMARY KEY
            CONSTRAINT DF_OrderPayments_Id DEFAULT (NEWSEQUENTIALID()),
        OrderId uniqueidentifier NOT NULL,
        Amount decimal(12, 2) NOT NULL,
        PaymentMethod nvarchar(12) NOT NULL,
        Reference nvarchar(100) NULL,
        PaidAt datetimeoffset(7) NOT NULL CONSTRAINT DF_OrderPayments_PaidAt DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT FK_OrderPayments_Orders FOREIGN KEY (OrderId)
            REFERENCES dbo.Orders (Id),
        CONSTRAINT CK_OrderPayments_Amount CHECK (Amount > 0),
        CONSTRAINT CK_OrderPayments_PaymentMethod CHECK (PaymentMethod IN (N'Cash', N'Card', N'UPI', N'Online'))
    );

    CREATE INDEX IX_OrderPayments_OrderId_PaidAt ON dbo.OrderPayments (OrderId, PaidAt DESC);
END;
GO
