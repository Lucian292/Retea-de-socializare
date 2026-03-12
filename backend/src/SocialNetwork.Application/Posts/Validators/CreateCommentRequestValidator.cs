using FluentValidation;
using SocialNetwork.Application.Posts.DTOs;

namespace SocialNetwork.Application.Posts.Validators;

public class CreateCommentRequestValidator : AbstractValidator<CreateCommentRequest>
{
    public CreateCommentRequestValidator()
    {
        RuleFor(x => x.Content)
            .NotEmpty().WithMessage("Comment content is required.")
            .MaximumLength(2000);
    }
}
