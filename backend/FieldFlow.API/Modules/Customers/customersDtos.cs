namespace FieldFlow.API.Modules.Customers;

public class CustomerDto
{
    public int Id { get; set; }
    public string Name { get; set; } = default!;
    public string? ContactName { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? Notes { get; set; }
    public int SiteCount { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class CustomerRequest
{
    [Required]
    [StringLength(150)]
    public string Name { get; set; } = default!;

    [StringLength(100)]
    public string? ContactName { get; set; }

    [RegularExpression(@"^\s*$|^[^@\s]+@[^@\s]+$")]
    [StringLength(190)]
    public string? Email { get; set; }

    [StringLength(30)]
    public string? Phone { get; set; }

    [StringLength(500)]
    public string? Notes { get; set; }
}

public class CustomerListQuery : PagingQuery
{
    public string? Search { get; set; }
    public string? Sort { get; set; }
}

public class CustomerLookup
{
    public int Id { get; set; }
    public string Name { get; set; } = default!;
}

public class SiteDto
{
    public int Id { get; set; }
    public int CustomerId { get; set; }
    public string CustomerName { get; set; } = default!;
    public string Name { get; set; } = default!;
    public string AddressLine { get; set; } = default!;
    public string City { get; set; } = default!;
    public string? PostalCode { get; set; }
    public decimal Latitude { get; set; }
    public decimal Longitude { get; set; }
    public string? ContactName { get; set; }
    public string? ContactPhone { get; set; }
    public string? AccessNotes { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class SiteRequest
{
    [Required]
    public int CustomerId { get; set; }

    [Required]
    [StringLength(150)]
    public string Name { get; set; } = default!;

    [Required]
    [StringLength(255)]
    public string AddressLine { get; set; } = default!;

    [Required]
    [StringLength(100)]
    public string City { get; set; } = default!;

    [StringLength(20)]
    public string? PostalCode { get; set; }

    [Required]
    [Range(-90, 90)]
    public decimal? Latitude { get; set; }

    [Required]
    [Range(-180, 180)]
    public decimal? Longitude { get; set; }

    [StringLength(100)]
    public string? ContactName { get; set; }

    [StringLength(30)]
    public string? ContactPhone { get; set; }

    [StringLength(500)]
    public string? AccessNotes { get; set; }
}

public class SiteListQuery : PagingQuery
{
    public int? CustomerId { get; set; }
    public string? Search { get; set; }
    public string? City { get; set; }
    public string? Sort { get; set; }
}

public class SiteLookup
{
    public int Id { get; set; }
    public string Name { get; set; } = default!;
    public int CustomerId { get; set; }
    public string CustomerName { get; set; } = default!;
    public string Address { get; set; } = default!;
    public decimal Latitude { get; set; }
    public decimal Longitude { get; set; }
}
