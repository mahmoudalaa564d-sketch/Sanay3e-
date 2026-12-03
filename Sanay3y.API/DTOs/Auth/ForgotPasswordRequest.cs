
using System.ComponentModel.DataAnnotations;

namespace Sanay3y.API.DTOs.Auth
{
    public class ForgotPasswordRequest
    {
        [Required]
        public string Identifier { get; set; } = string.Empty;
    }
}
