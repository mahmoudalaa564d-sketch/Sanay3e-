using System.ComponentModel.DataAnnotations;

namespace Sanay3y.API.DTOs.Auth
{
    public class ResetPasswordRequest
    {
        [Required]
        public string Identifier { get; set; } = string.Empty;

        [Required]
        [RegularExpression(
            @"^[0-9]{6}$",
            ErrorMessage = "OTP must contain exactly 6 digits.")]
        public string OtpCode { get; set; } = string.Empty;

        [Required]
        [MinLength(8)]
        public string NewPassword { get; set; } = string.Empty;

        [Required]
        [Compare(nameof(NewPassword))]
        public string ConfirmPassword { get; set; } = string.Empty;
    }
}