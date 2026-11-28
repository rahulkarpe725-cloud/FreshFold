USE [FreshfoldLaundry];
GO

IF OBJECT_ID(N'dbo.Services', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Services
    (
        Id nvarchar(50) NOT NULL CONSTRAINT PK_Services PRIMARY KEY,
        Name nvarchar(50) NOT NULL,
        MarathiName nvarchar(100) NOT NULL,
        PricePerItem decimal(12, 2) NOT NULL,
        IsActive bit NOT NULL CONSTRAINT DF_Services_IsActive DEFAULT (1),
        CONSTRAINT CK_Services_PricePerItem CHECK (PricePerItem >= 0)
    );

    CREATE UNIQUE INDEX IX_Services_Name ON dbo.Services (Name);
END;
GO

INSERT INTO dbo.Services (Id, Name, MarathiName, PricePerItem)
SELECT seed.Id, seed.Name, seed.MarathiName, seed.PricePerItem
FROM (VALUES
    (N'Wash & fold', N'Wash & fold', N'धुलाई व घडी', CAST(40.00 AS decimal(12, 2))),
    (N'Wash & iron', N'Wash & iron', N'धुलाई व इस्त्री', CAST(60.00 AS decimal(12, 2))),
    (N'Iron only', N'Iron only', N'फक्त इस्त्री', CAST(12.00 AS decimal(12, 2))),
    (N'Dry cleaning', N'Dry cleaning', N'ड्राय क्लिनिंग', CAST(150.00 AS decimal(12, 2))),
    (N'Bedding & linens', N'Bedding & linens', N'बेडिंग व लिनेन', CAST(100.00 AS decimal(12, 2))),
    (N'Alterations', N'Alterations', N'कपड्यांची दुरुस्ती', CAST(80.00 AS decimal(12, 2))),
    (N'Saree care', N'Saree care', N'साडीची निगा', CAST(200.00 AS decimal(12, 2))),
    (N'Shoe cleaning', N'Shoe cleaning', N'बूट स्वच्छता', CAST(250.00 AS decimal(12, 2)))
) AS seed (Id, Name, MarathiName, PricePerItem)
WHERE NOT EXISTS
(
    SELECT 1
    FROM dbo.Services AS existing
    WHERE existing.Id = seed.Id
);
GO
