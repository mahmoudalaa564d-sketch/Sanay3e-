using System.ComponentModel.DataAnnotations;

namespace Sanay3y.API.DTOs.Auth
{
    public class VerifyResetOtpRequest
    {
        [Required]
        public string Identifier { get; set; } = string.Empty;

        [Required]
        [RegularExpression(
            @"^[0-9]{6}$",
            ErrorMessage = "OTP must contain exactly 6 digits.")]
        public string OtpCode { get; set; } = string.Empty;
    }
}