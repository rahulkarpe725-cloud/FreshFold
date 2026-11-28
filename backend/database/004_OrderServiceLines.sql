USE [FreshfoldLaundry];
GO

IF OBJECT_ID(N'dbo.OrderServiceLines', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.OrderServiceLines
    (
        Id bigint IDENTITY(1, 1) NOT NULL CONSTRAINT PK_OrderServiceLines PRIMARY KEY,
        OrderId uniqueidentifier NOT NULL,
        ServiceId nvarchar(50) NOT NULL,
        ServiceName nvarchar(50) NOT NULL,
        Items int NOT NULL,
        UnitPrice decimal(12, 4) NOT NULL,
        LineTotal decimal(12, 2) NOT NULL,
        CONSTRAINT FK_OrderServiceLines_Orders FOREIGN KEY (OrderId)
            REFERENCES dbo.Orders (Id) ON DELETE CASCADE,
        CONSTRAINT CK_OrderServiceLines_Items CHECK (Items > 0),
        CONSTRAINT CK_OrderServiceLines_UnitPrice CHECK (UnitPrice >= 0),
        CONSTRAINT CK_OrderServiceLines_LineTotal CHECK (LineTotal >= 0)
    );

    CREATE INDEX IX_OrderServiceLines_OrderId_Id ON dbo.OrderServiceLines (OrderId, Id);
END;
GO

INSERT INTO dbo.OrderServiceLines (OrderId, ServiceId, ServiceName, Items, UnitPrice, LineTotal)
SELECT orderRow.Id,
       orderRow.Service,
       orderRow.Service,
       orderRow.Items,
       CAST(orderRow.Total / orderRow.Items AS decimal(12, 4)),
       orderRow.Total
FROM dbo.Orders AS orderRow
WHERE NOT EXISTS
(
    SELECT 1
    FROM dbo.OrderServiceLines AS line
    WHERE line.OrderId = orderRow.Id
);
GO
