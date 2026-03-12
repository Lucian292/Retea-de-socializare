using FluentValidation;
using SocialNetwork.Application.Auth.DTOs;

namespace SocialNetwork.Application.Auth.Validators;

public class RegisterRequestValidator : AbstractValidator<RegisterRequest>
{
    public RegisterRequestValidator()
    {
        RuleFor(x => x.Username)
            .NotEmpty().WithMessage("Username is required.")
            .MinimumLength(3)
            .MaximumLength(32)
            .Matches("^[a-zA-Z0-9._]+$").WithMessage("Username contains invalid characters.");

        RuleFor(x => x.Email)
            .NotEmpty().WithMessage("Email is required.")
            .EmailAddress().WithMessage("Email format is invalid.")
            .MaximumLength(320);

        RuleFor(x => x.Password)
            .NotEmpty().WithMessage("Password is required.")
            .MinimumLength(8).WithMessage("Password must have at least 8 characters.")
            .Matches("[A-Z]").WithMessage("Password must include at least one uppercase letter.")
            .Matches("[a-z]").WithMessage("Password must include at least one lowercase letter.")
            .Matches("[0-9]").WithMessage("Password must include at least one number.");

        RuleFor(x => x.ConfirmPassword)
            .Equal(x => x.Password).WithMessage("Password confirmation does not match.");
    }
}
