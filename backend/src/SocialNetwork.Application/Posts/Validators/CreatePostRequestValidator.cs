using FluentValidation;
using SocialNetwork.Application.Posts.DTOs;

namespace SocialNetwork.Application.Posts.Validators;

public class CreatePostRequestValidator : AbstractValidator<CreatePostRequest>
{
    public CreatePostRequestValidator()
    {
        RuleFor(x => x.Content)
            .MaximumLength(5000)
            .When(x => !string.IsNullOrWhiteSpace(x.Content));
    }
}
