USE [FreshfoldLaundry];
GO

IF COL_LENGTH(N'dbo.Services', N'DisplayOrder') IS NULL
BEGIN
    ALTER TABLE dbo.Services
    ADD DisplayOrder int NOT NULL CONSTRAINT DF_Services_DisplayOrder DEFAULT (0);
END;
GO

WITH ordered AS
(
    SELECT Id,
           ROW_NUMBER() OVER (ORDER BY Name) - 1 AS DisplayOrder
    FROM dbo.Services
)
UPDATE services
SET services.DisplayOrder = ordered.DisplayOrder
FROM dbo.Services AS services
INNER JOIN ordered ON ordered.Id = services.Id;
GO
