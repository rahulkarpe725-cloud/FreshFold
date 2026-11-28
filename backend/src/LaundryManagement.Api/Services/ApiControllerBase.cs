using Microsoft.AspNetCore.Mvc;

namespace LaundryManagement.Api.Services;

[ApiController]
public abstract class ApiControllerBase : ControllerBase
{
    protected ActionResult<T> ToActionResult<T>(ServiceResult<T> result)
    {
        if (result.NotFound)
        {
            return NotFound();
        }

        if (result.Error is not null)
        {
            ModelState.AddModelError(result.Error.Field, result.Error.Message);
            return ValidationProblem(ModelState);
        }

        return Ok(result.Value);
    }
}
