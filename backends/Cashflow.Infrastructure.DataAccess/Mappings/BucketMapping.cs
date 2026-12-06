using Cashflow.Core;
using Cashflow.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Cashflow.Infrastructure.DataAccess.Mappings;

internal class BucketMapping : OwnableEntityMapping<Bucket>
{
    public override void Configure(EntityTypeBuilder<Bucket> builder)
    {
        base.Configure(builder);

        builder.ToTable("Buckets");

        builder.Property(b => b.Kind)
            .HasColumnName("Kind")
            .HasConversion<short>()
            .IsRequired();

        builder.Property(b => b.Nickname)
            .HasColumnName("Nickname")
            .HasMaxLength(60)
            .IsRequired();

        builder.Property(b => b.Balance)
            .HasColumnName("Balance")
            .HasColumnType("NUMERIC(12, 4)")
            .IsRequired();

        builder.Property(b => b.Goal)
            .HasColumnName("Goal")
            .HasColumnType("NUMERIC(12, 4)");

        builder.Property(b => b.CardBrand)
            .HasColumnName("CardBrand")
            .HasMaxLength(30);

        builder.Property(b => b.CardLast4)
            .HasColumnName("CardLast4")
            .HasColumnType("CHAR(4)");

        builder.Property(b => b.CardExpiry)
            .HasColumnName("CardExpiry")
            .HasColumnType("CHAR(5)");

        builder.Property(b => b.CardType)
            .HasColumnName("CardType")
            .HasConversion<short?>();
    }
}
