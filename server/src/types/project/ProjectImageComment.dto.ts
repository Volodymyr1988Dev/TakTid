import {
  IsString,
  IsNotEmpty,
  MaxLength,
} from 'class-validator'

export class CreateProjectImageCommentDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  content!: string
}

export class UpdateProjectImageCommentDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  content!: string
}